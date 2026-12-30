import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app, cleanUp, prisma, registerOwner } from './helpers.js';

const ring = {
  name: 'Sample 22K ring', metal: 'GOLD', purity: 'K22', weightGrams: '10.125',
  purchaseCost: '98000.50', makingCharges: '9000', additionalCosts: '500',
  sellingPrice: '150000', minMarginPct: '12',
};
let a;
let b;

beforeAll(async () => { [a, b] = await Promise.all([registerOwner(), registerOwner()]); });
afterAll(cleanUp);

const call = (method, path, token, body) => {
  const req = request(app)[method](`/api/products${path}`).set('Authorization', `Bearer ${token}`);
  return body ? req.send(body) : req;
};
const create = async (token, change = {}) => (await call('post', '', token, { ...ring, ...change })).body.product;

describe('products', () => {
  it('requires a login', async () => {
    expect((await request(app).get('/api/products')).status).toBe(401);
  });

  it('creates a product with exact decimals and a default target', async () => {
    const res = await call('post', '', a.token, ring);
    expect(res.status).toBe(201);
    expect(res.body.product).toMatchObject({
      name: ring.name, weightGrams: '10.125', purchaseCost: '98000.5', targetMarginPct: '17',
    });
    expect(res.body.product).not.toHaveProperty('businessId');
  });

  it('updates a product and records only real price changes', async () => {
    const { id } = await create(a.token);
    await call('put', `/${id}`, a.token, { ...ring, name: 'Renamed' });
    const res = await call('put', `/${id}`, a.token, { ...ring, sellingPrice: '155000' });
    expect(res.status).toBe(200);
    expect(res.body.product.sellingPrice).toBe('155000');
    const history = await prisma.pricingHistory.findMany({ where: { productId: id }, orderBy: { changedAt: 'asc' } });
    expect(history.map((h) => [h.oldSellingPrice?.toString() ?? null, h.newSellingPrice.toString()]))
      .toEqual([[null, '150000'], ['150000', '155000']]);
  });

  it('deletes a product', async () => {
    const { id } = await create(a.token);
    expect((await call('delete', `/${id}`, a.token)).status).toBe(204);
    expect((await call('delete', `/${id}`, a.token)).status).toBe(404);
  });

  it.each([
    ['purity', { purity: 'S925' }],
    ['purity', { metal: 'SILVER' }],
    ['targetMarginPct', { targetMarginPct: '5' }],
    ['weightGrams', { weightGrams: '0' }],
    ['weightGrams', { weightGrams: '1.2345' }],
    ['weightGrams', { weightGrams: '99999999' }],
    ['sellingPrice', { sellingPrice: '-1' }],
    ['purchaseCost', { purchaseCost: '' }],
    ['minMarginPct', { minMarginPct: '100' }],
    ['name', { name: ' ' }],
  ])('rejects an invalid %s %j', async (field, change) => {
    const res = await call('post', '', a.token, { ...ring, ...change });
    expect(res.status).toBe(400);
    expect(res.body.error.fields[field]).toBeTruthy();
  });

  it('treats a malformed id as not found', async () => {
    expect((await call('delete', '/not-an-id', a.token)).status).toBe(404);
  });
});

describe('business isolation', () => {
  it("hides, and refuses to change, another business's products", async () => {
    const { id } = await create(a.token, { name: 'Private to A' });
    const list = await call('get', '', b.token);
    expect(list.status).toBe(200);
    expect(list.body.products).toEqual([]);
    expect((await call('put', `/${id}`, b.token, { ...ring, name: 'Taken' })).status).toBe(404);
    expect((await call('delete', `/${id}`, b.token)).status).toBe(404);
    const mine = (await call('get', '', a.token)).body.products.find((p) => p.id === id);
    expect(mine.name).toBe('Private to A');
  });

  it('ignores a business id sent in the body', async () => {
    const { id } = await create(b.token, { businessId: a.user.business.id });
    const saved = await prisma.product.findUnique({ where: { id } });
    expect(saved.businessId).toBe(b.user.business.id);
  });
});
