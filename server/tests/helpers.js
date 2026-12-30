import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { createInsightService } from '../src/services/insight.service.js';

const testPrice = { source: 'test', pricedAt: new Date('2026-12-28'), isStale: false, isMock: true };
const market = {
  getCurrent: async () => [
    { metal: 'GOLD', inrPerGram: '10000', changes: {}, ...testPrice },
    { metal: 'SILVER', inrPerGram: '100', changes: {}, ...testPrice },
  ],
  getSavedRates: async () => ({ GOLD: '10000', SILVER: '100' }),
  getDailySeries: async () => [{ date: '2026-12-28', inrPerGram: '10000' }],
};

// Gold is estimated 5% higher in 30 days, within 9,500 to 11,500. Silver has no forecast.
const forecasts = {
  getForecasts: async () => [
    {
      metal: 'GOLD',
      basePrice: '10000',
      horizons: [7, 15, 30].map((horizonDays) => ({ horizonDays, estimate: '10500', low: '9500', high: '11500', changePct: '5.00' })),
    },
    { metal: 'SILVER', basePrice: '100', horizons: null },
  ],
};

export const app = createApp({ checkDatabase: async () => {}, authAttemptLimit: 1000, market, forecasts, insights: createInsightService({ ai: null }) });
export { prisma };

const businessIds = [];

export function newOwner(overrides = {}) {
  return {
    businessName: 'Test Jewellers',
    name: 'Test Owner',
    email: `test-${randomUUID()}@example.test`,
    password: 'correct-horse-9',
    ...overrides,
  };
}

export async function registerOwner(overrides) {
  const owner = newOwner(overrides);
  const res = await request(app).post('/api/auth/register').send(owner);
  if (res.body.user) businessIds.push(res.body.user.business.id);
  return { owner, res, token: res.body.token, user: res.body.user };
}

// Removes only the businesses this test file created; related rows cascade.
export async function cleanUp() {
  await prisma.business.deleteMany({ where: { id: { in: businessIds } } });
  await prisma.$disconnect();
}
