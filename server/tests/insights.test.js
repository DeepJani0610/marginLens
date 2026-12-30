import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createGemini } from '../src/services/gemini.js';
import { createInsightService } from '../src/services/insight.service.js';
import { app, cleanUp, registerOwner } from './helpers.js';

const item = (name, status, reason, projectedPct, change = {}) => ({
  product: {
    id: `id-${name}`, name, metal: 'GOLD', purity: 'K22', sellingPrice: '150000', purchaseCost: '777777',
    minMarginPct: '10', targetMarginPct: '15', ...change,
  },
  current: { replacementCost: '120000.00', marginPct: '20.00' },
  projected: { replacementCost: '121000.00', marginPct: projectedPct, suggestedPrice: '160000' },
  worstCase: { marginPct: '4.00' },
  marginChange: '-1.00',
  risk: { status, reason },
});
const margins = (items) => ({ horizonDays: 30, isMock: false, isStale: false, summary: { total: items.length }, items });
const risky = () => margins([
  item('Healthy ring', 'HEALTHY', null, '19.00'),
  item('Chain 916', 'WARNING', 'BELOW_TARGET', '12.00'),
  item('Bangle', 'CRITICAL', 'BELOW_MINIMUM', '6.00'),
]);
const forecasts = [{ metal: 'GOLD', horizons: [{ horizonDays: 30, estimate: '1', low: '1', high: '1', changePct: '-1.50' }] }];
const answer = (change = {}) => ({
  headline: 'Two pieces need attention.', marketOutlook: 'Gold may ease, but the range is wide.',
  products: [{ ref: 'P1', explanation: 'The Bangle earns too little.', action: 'Raise its price.' },
    { ref: 'P2', explanation: 'Chain 916 is a 22K piece near its limit over the next 30 days.', action: 'Review it soon.' }],
  nextSteps: ['Reprice the Bangle first.'],
  ...change,
});

function setup(reply = answer()) {
  const call = vi.fn(async () => (typeof reply === 'function' ? reply() : reply));
  const ai = createGemini({ models: ['main', 'backup'], call, log: () => {} });
  let time = 0;
  const service = createInsightService({ ai, now: () => time, log: () => {} });
  return { call, service, advance: (ms) => { time += ms; } };
}

describe('insights', () => {
  it('shows rule-based text without contacting the AI', async () => {
    const { service, call } = setup();
    const result = service.read(risky(), forecasts, 'b1');
    expect(result).toMatchObject({ generatedBy: 'rules', aiStatus: 'not_requested' });
    expect(result.products.map((p) => p.name)).toEqual(['Bangle', 'Chain 916']);
    expect(result.products.every((p) => p.explanation && p.action)).toBe(true);
    expect(call).not.toHaveBeenCalled();
  });

  it('puts AI words beside MarginLens figures, then remembers them', async () => {
    const { service, call } = setup();
    const result = await service.generate(risky(), forecasts, 'b1');
    expect(result).toMatchObject({ generatedBy: 'ai', aiStatus: 'ready', model: 'main' });
    expect(result.products[0]).toMatchObject({ name: 'Bangle', projectedMarginPct: '6.00', suggestedPrice: '160000', action: 'Raise its price.' });
    expect(service.read(risky(), forecasts, 'b1').generatedBy).toBe('ai');
    expect(service.read(risky(), forecasts, 'b2').generatedBy).toBe('rules');
    expect(call).toHaveBeenCalledTimes(1);
  });

  it('sends only what is needed', async () => {
    const { service, call } = setup();
    await service.generate(risky(), forecasts, 'business-secret-id');
    const sent = JSON.stringify(call.mock.calls);
    expect(sent).toContain('Bangle');
    expect(sent).not.toMatch(/777777|id-Bangle|business-secret-id|Healthy ring/);
  });

  it.each([
    ['a rupee price', { headline: 'Charge ₹2,75,000 now.' }],
    ['a percentage', { nextSteps: ['Aim for 10% more.'] }],
    ['a bare number', { marketOutlook: 'Gold could reach 13000.' }],
    ['a worded amount', { headline: 'Raise prices by ten percent.' }],
    ['an unknown product', { products: [...answer().products, { ref: 'P9', explanation: 'x', action: 'y' }] }],
    ['a missing product', { products: answer().products.slice(1) }],
    ['the wrong shape', { nextSteps: 'none' }],
  ])('rejects an answer with %s and falls back to rules', async (_, change) => {
    const { service, call } = setup(answer(change));
    expect(await service.generate(risky(), forecasts, 'b1')).toMatchObject({ generatedBy: 'rules', aiStatus: 'failed' });
    expect(call).toHaveBeenCalledTimes(2);
  });

  it('uses the backup model when the first fails', async () => {
    let n = 0;
    const { service } = setup(() => { n += 1; if (n === 1) throw new Error('slow'); return answer(); });
    expect(await service.generate(risky(), forecasts, 'b1')).toMatchObject({ generatedBy: 'ai', model: 'backup' });
  });

  it('drops old AI text when a product changes or time passes', async () => {
    const { service, advance } = setup();
    await service.generate(risky(), forecasts, 'b1');
    const edited = risky();
    edited.items[2].product.sellingPrice = '165000';
    expect(service.read(edited, forecasts, 'b1').generatedBy).toBe('rules');
    advance(61 * 60_000);
    expect(service.read(risky(), forecasts, 'b1').generatedBy).toBe('rules');
  });

  it('makes one request for repeated clicks', async () => {
    const { service, call } = setup();
    await Promise.all([service.generate(risky(), forecasts, 'b1'), service.generate(risky(), forecasts, 'b1')]);
    await service.generate(risky(), forecasts, 'b1');
    expect(call).toHaveBeenCalledTimes(1);
  });

  it('works without a key, and without products', async () => {
    const service = createInsightService({ ai: null });
    expect(await service.generate(risky(), forecasts, 'b1')).toMatchObject({ generatedBy: 'rules', aiStatus: 'not_configured' });
    const { service: withAi, call } = setup();
    expect((await withAi.generate(margins([]), forecasts, 'b1')).products).toEqual([]);
    expect(call).not.toHaveBeenCalled();
  });
});

describe('insight endpoints', () => {
  let owner;
  beforeAll(async () => { owner = await registerOwner(); });
  afterAll(cleanUp);

  it('needs a login and a supported horizon', async () => {
    expect((await request(app).get('/api/insights')).status).toBe(401);
    expect((await request(app).post('/api/insights')).status).toBe(401);
    const get = (q) => request(app).get(`/api/insights${q}`).set('Authorization', `Bearer ${owner.token}`);
    expect((await get('?days=9')).status).toBe(400);
    expect((await get('?days=7')).body).toMatchObject({ horizonDays: 7, generatedBy: 'rules', products: [] });
  });
});
