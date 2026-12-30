import { Decimal } from 'decimal.js';
import { evaluateProduct } from '../pricing/engine.js';
import { classifyRisk } from '../pricing/risk.js';
import { getProduct, listProducts } from './product.service.js';

const NO_PROJECTION = { projected: null, worstCase: null, marginChange: null, risk: null };

function analyse(product, { prices, forecasts, horizonDays, dutyPct }) {
  const forMetal = ({ metal }) => metal === product.metal;
  const current = evaluateProduct(product, prices.find(forMetal).inrPerGram, dutyPct);
  const forecast = forecasts.find(forMetal)?.horizons?.find((h) => h.horizonDays === horizonDays);
  if (!forecast) return { product, current, ...NO_PROJECTION };

  const projected = evaluateProduct(product, forecast.estimate, dutyPct);
  const worstCase = evaluateProduct(product, forecast.high, dutyPct);
  return {
    product,
    current,
    projected,
    worstCase,
    // Percentage points. Negative means the margin is expected to shrink.
    marginChange: new Decimal(projected.marginPct).minus(current.marginPct).toFixed(2),
    risk: classifyRisk({
      projected: projected.marginPct,
      worstCase: worstCase.marginPct,
      minimum: product.minMarginPct,
      target: product.targetMarginPct,
    }),
  };
}

function summarise(items) {
  const count = (status) => items.filter(({ risk }) => risk?.status === status).length;
  const projected = items.filter((item) => item.projected).map((item) => item.projected.marginPct);
  return {
    total: items.length,
    critical: count('CRITICAL'),
    warning: count('WARNING'),
    healthy: count('HEALTHY'),
    unavailable: items.length - projected.length,
    averageProjectedMarginPct: projected.length > 0
      ? Decimal.sum(...projected).div(projected.length).toFixed(2)
      : null,
  };
}

async function loadContext({ market, forecasts }, { business }, horizonDays) {
  // Forecasting refreshes prices first, so both use the same price.
  const forecastList = await forecasts.getForecasts();
  return { forecasts: forecastList, prices: await market.getCurrent(), horizonDays, dutyPct: business.importDutyPct };
}

export async function getMargins(services, user, horizonDays) {
  const [products, context] = await Promise.all([
    listProducts(user.businessId),
    loadContext(services, user, horizonDays),
  ]);
  const items = products.map((product) => analyse(product, context));
  return {
    horizonDays,
    isMock: context.prices.some((price) => price.isMock),
    isStale: context.prices.some((price) => price.isStale),
    summary: summarise(items),
    items,
  };
}

export async function getMargin(services, user, productId, horizonDays) {
  const product = await getProduct(user.businessId, productId);
  return { horizonDays, item: analyse(product, await loadContext(services, user, horizonDays)) };
}
