import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app, cleanUp, prisma, registerOwner } from './helpers.js';

const ring = {
  name: 'Sample ring', metal: 'GOLD', purity: 'K22', weightGrams: '10', purchaseCost: '1', makingCharges: '9000',
  additionalCosts: '500', sellingPrice: '150000', minMarginPct: '10', targetMarginPct: '20',
};
let a;
let b;
let product;
const call = (method, path, token) => request(app)[method](`/api${path}`).set('Authorization', `Bearer ${token}`);

beforeAll(async () => {
  [a, b] = await Promise.all([registerOwner(), registerOwner()]);
  product = (await call('post', '/products', a.token).send(ring)).body.product;
});
afterAll(cleanUp);

// The helper app uses a fixed test price of 10,000 per gram.
describe('margins', () => {
  it('returns current margins for the owner only', async () => {
    const mine = await call('get', '/margins', a.token);
    expect(mine.status).toBe(200);
    expect(mine.body.items).toHaveLength(1);
    expect(mine.body.items[0]).toMatchObject({ product: { id: product.id, name: ring.name }, current: { marginPct: '23.44', suggestedPrice: '143550' } });
    expect((await call('get', '/margins', b.token)).body.items).toEqual([]);
    expect((await call('get', `/margins/${product.id}`, a.token)).body.item.current.replacementCost).toBe('114840.00');
    expect((await call('get', `/margins/${product.id}`, b.token)).status).toBe(404);
    expect((await call('get', '/margins/nope', a.token)).status).toBe(404);
  });

  it('projects the margin, the change, the risk and the price that fixes it', async () => {
    const { body } = await call('get', '/margins?days=30', a.token);
    // 10,500 plus 15% is 12,075. Metal 1,10,607 plus 9,500 is 1,20,107.
    expect(body).toMatchObject({ horizonDays: 30, isMock: true, isStale: false });
    expect(body.items[0]).toMatchObject({
      projected: { replacementCost: '120107.00', marginPct: '19.93', suggestedPrice: '150134' },
      worstCase: { marginPct: '12.91' },
      marginChange: '-3.51',
      risk: { status: 'WARNING', reason: 'BELOW_TARGET' },
    });
    expect(body.summary).toEqual({ total: 1, critical: 0, warning: 1, healthy: 0, unavailable: 0, averageProjectedMarginPct: '19.93' });
  });

  it('keeps the current margin when no forecast is possible', async () => {
    const c = await registerOwner();
    await call('post', '/products', c.token).send({ ...ring, name: 'Sample anklet', metal: 'SILVER', purity: 'S925' });
    const { body } = await call('get', '/margins', c.token);
    expect(body.items[0]).toMatchObject({ projected: null, worstCase: null, marginChange: null, risk: null });
    expect(body.items[0].current.marginPct).toBeTruthy();
    expect(body.summary).toMatchObject({ unavailable: 1, averageProjectedMarginPct: null });
  });

  it('accepts only the supported horizons', async () => {
    expect((await call('get', '/margins?days=8', a.token)).status).toBe(400);
    expect((await call('get', '/margins?days=7', a.token)).body.horizonDays).toBe(7);
  });

  it('records the rate and margin behind each price change', async () => {
    const [entry] = await prisma.pricingHistory.findMany({ where: { productId: product.id } });
    expect(entry.metalRate.toString()).toBe('11500');
    expect(entry.marginPct.toString()).toBe('23.44');
  });

  it("changes only the owner's duty, and margins follow", async () => {
    const res = await call('put', '/business', a.token).send({ importDutyPct: '0' });
    expect(res.status).toBe(200);
    expect(res.body.business.importDutyPct).toBe('0');
    expect((await call('get', '/margins', a.token)).body.items[0].current.metalRate).toBe('10000.00');
    expect((await call('get', '/metal-prices', b.token)).body.importDutyPct).toBe('15');
    expect((await call('put', '/business', a.token).send({ importDutyPct: '-1' })).status).toBe(400);
  });
});

describe('metal prices', () => {
  it('needs a login', async () => {
    expect((await request(app).get('/api/metal-prices')).status).toBe(401);
  });

  it('shows both rates and each purity', async () => {
    const [gold] = (await call('get', '/metal-prices', b.token)).body.metals;
    expect(gold).toMatchObject({ metal: 'GOLD', internationalPerGram: '10000.00', domesticPerGram: '11500.00' });
    expect(gold.purities).toEqual({ K18: '8625.00', K22: '10534.00', K24: '11488.50' });
  });

  it('returns history, and rejects an unknown metal or range', async () => {
    const res = await call('get', '/metal-prices/history?metal=GOLD&days=30', b.token);
    expect(res.body.points).toEqual([{ date: '2026-12-28', international: '10000.00', domestic: '11500.00' }]);
    expect((await call('get', '/metal-prices/history?metal=TIN', b.token)).status).toBe(400);
    expect((await call('get', '/metal-prices/history?metal=GOLD&days=9999', b.token)).status).toBe(400);
  });
});

describe('forecasts', () => {
  it('needs a login and includes duty', async () => {
    expect((await request(app).get('/api/forecasts')).status).toBe(401);
    const { body } = await call('get', '/forecasts', b.token);
    expect(body.metals[0]).toMatchObject({ metal: 'GOLD', current: '11500.00' });
    expect(body.metals[0].horizons[2]).toEqual({ horizonDays: 30, estimate: '12075.00', low: '10925.00', high: '13225.00', changePct: '5.00' });
    expect(body.metals[1].horizons).toBeNull();
  });
});
