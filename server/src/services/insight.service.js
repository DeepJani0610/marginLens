import { ANSWER_JSON_SCHEMA, checkAnswer, describeByRules, INSTRUCTIONS } from './insight.text.js';

const MAX_PRODUCTS = 10;
const KEEP_MS = 60 * 60_000;
const SEVERITY = { CRITICAL: 0, WARNING: 1 };

function selectAtRisk(items) {
  return items.filter(({ risk }) => risk && risk.status !== 'HEALTHY')
    .sort((a, b) => SEVERITY[a.risk.status] - SEVERITY[b.risk.status]
      || Number(a.projected.marginPct) - Number(b.projected.marginPct));
}

function toProduct({ product, current, projected, worstCase, risk }, index) {
  const isPriceEnough = Number(projected.suggestedPrice) <= Number(product.sellingPrice);
  return {
    ref: `P${index + 1}`,
    id: product.id,
    name: product.name,
    metal: product.metal,
    purity: product.purity,
    status: risk.status,
    reason: risk.reason,
    sellingPrice: product.sellingPrice.toString(),
    currentMarginPct: current.marginPct,
    projectedMarginPct: projected.marginPct,
    worstCaseMarginPct: worstCase.marginPct,
    suggestedPrice: isPriceEnough ? null : projected.suggestedPrice,
    minMarginPct: product.minMarginPct.toString(),
    targetMarginPct: product.targetMarginPct.toString(),
    replacementCost: projected.replacementCost,
  };
}

function buildContext(margins, forecasts) {
  const atRisk = selectAtRisk(margins.items);
  return {
    horizonDays: margins.horizonDays,
    isMock: margins.isMock,
    isStale: margins.isStale,
    total: margins.items.length,
    atRiskCount: atRisk.length,
    products: atRisk.slice(0, MAX_PRODUCTS).map(toProduct),
    forecasts: forecasts.flatMap(({ metal, horizons }) => {
      const match = horizons?.find((h) => h.horizonDays === margins.horizonDays);
      return match ? [{ metal, changePct: match.changePct }] : [];
    }),
  };
}

// The only business data that leaves the server. No ids, people, business name or purchase cost.
function toFacts({ horizonDays, total, atRiskCount, products, forecasts }) {
  return {
    periodDays: horizonDays,
    productsTotal: total,
    productsAtRisk: atRiskCount,
    metalEstimates: forecasts.map(({ metal, changePct }) => ({ metal, estimatedChangePct: changePct })),
    products: products.map((p) => ({
      ref: p.ref,
      name: p.name,
      metal: p.metal,
      purity: p.purity,
      status: p.status,
      reason: p.reason,
      sellingPrice: p.sellingPrice,
      projectedReplacementCost: p.replacementCost,
      currentMarginPct: p.currentMarginPct,
      projectedMarginPct: p.projectedMarginPct,
      marginIfPricesRisePct: p.worstCaseMarginPct,
      minimumMarginPct: p.minMarginPct,
      targetMarginPct: p.targetMarginPct,
      priceForTarget: p.suggestedPrice,
    })),
  };
}

// Text is reused only while the products, their order and their risks are the same.
const fingerprint = ({ products, forecasts, total }) => JSON.stringify([
  total,
  products.map((p) => [p.id, p.name, p.reason, p.sellingPrice, p.minMarginPct, p.targetMarginPct, p.suggestedPrice === null]),
  forecasts.map(({ metal, changePct }) => [metal, Math.sign(changePct)]),
]);

export function createInsightService({ ai, now = Date.now, log = console.warn }) {
  const saved = new Map();
  const pending = new Map();

  function present(context, written, meta) {
    const byRef = new Map(written.products.map((p) => [p.ref, p]));
    const { forecasts, ...rest } = context;
    return {
      ...rest,
      ...meta,
      headline: written.headline,
      marketOutlook: written.marketOutlook,
      nextSteps: written.nextSteps,
      products: context.products.map(({ ref, ...product }) => {
        const { explanation, action } = byRef.get(ref);
        return { ...product, explanation, action };
      }),
    };
  }

  const byRules = (context, aiStatus) => present(context, describeByRules(context), { generatedBy: 'rules', aiStatus });

  function findSaved(key, context) {
    const entry = saved.get(key);
    if (!entry || now() - entry.at > KEEP_MS || entry.fingerprint !== fingerprint(context)) return null;
    return present(context, entry.answer, {
      generatedBy: 'ai', aiStatus: 'ready', model: entry.model, generatedAt: new Date(entry.at).toISOString(),
    });
  }

  async function askAi(key, context) {
    const { result, model } = await ai.generate({
      instructions: INSTRUCTIONS,
      facts: toFacts(context),
      schema: ANSWER_JSON_SCHEMA,
      check: (value) => checkAnswer(value, context.products),
    });
    saved.set(key, { answer: result, model, at: now(), fingerprint: fingerprint(context) });
  }

  return {
    /** Never contacts the AI. */
    read(margins, forecasts, businessId) {
      const context = buildContext(margins, forecasts);
      return findSaved(`${businessId}:${context.horizonDays}`, context)
        ?? byRules(context, ai ? 'not_requested' : 'not_configured');
    },

    async generate(margins, forecasts, businessId) {
      const context = buildContext(margins, forecasts);
      if (!ai) return byRules(context, 'not_configured');
      if (context.total === 0) return byRules(context, 'not_requested');
      const key = `${businessId}:${context.horizonDays}`;
      const existing = findSaved(key, context);
      if (existing) return existing;
      try {
        if (!pending.has(key)) pending.set(key, askAi(key, context).finally(() => pending.delete(key)));
        await pending.get(key);
      } catch (error) {
        log('AI insights failed:', error.message);
      }
      return findSaved(key, context) ?? byRules(context, 'failed');
    },
  };
}
