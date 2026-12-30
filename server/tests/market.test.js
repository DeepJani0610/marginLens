import { describe, expect, it, vi } from 'vitest';
import { createMarketService } from '../src/services/market.service.js';
import { createLiveProviders } from '../src/services/priceProviders.js';

const NOW = new Date('2026-12-29T10:00:00Z');
const daysAgo = (n) => new Date(Date.UTC(2026, 11, 29 - n));

function memoryRepo(rows = []) {
  return {
    rows,
    save: async (items) => {
      for (const item of items) {
        if (!rows.some((r) => r.metal === item.metal && r.source === item.source && +r.pricedAt === +item.pricedAt)) rows.push(item);
      }
    },
    findSince: async (metal, since, isMock) => rows
      .filter((r) => r.metal === metal && r.isMock === isMock && r.pricedAt >= since).sort((a, b) => a.pricedAt - b.pricedAt),
    findLatest: async (metal, isMock) => rows
      .filter((r) => r.metal === metal && r.isMock === isMock).sort((a, b) => b.pricedAt - a.pricedAt)[0] ?? null,
  };
}
const row = (metal, inrPerGram, pricedAt, source = 'history') => ({ metal, inrPerGram: String(inrPerGram), pricedAt, source, isMock: false });
const live = [row('GOLD', 11000, NOW, 'live'), row('SILVER', 130, NOW, 'live')];

function setup({ rows, fetchLive = vi.fn(async () => live), fetchDay = vi.fn(async () => []) } = {}) {
  const repo = memoryRepo(rows);
  let time = NOW;
  const service = createMarketService({
    repo,
    providers: { isMock: false, historySource: 'history', fetchLive, fetchDay },
    now: () => time,
    log: () => {},
  });
  return { repo, service, fetchLive, fetchDay, advance: (ms) => { time = new Date(+time + ms); } };
}

describe('current prices', () => {
  it('saves the live price and reports movement since the previous day', async () => {
    const { service, repo } = setup({ rows: [row('GOLD', 10000, daysAgo(1)), row('GOLD', 8000, daysAgo(7))] });
    const [gold, silver] = await service.getCurrent();
    expect(gold).toMatchObject({ metal: 'GOLD', inrPerGram: '11000', isStale: false, isMock: false });
    expect(gold.changes).toEqual({ day: '10.00', week: '37.50', month: null });
    expect(silver.changes.day).toBeNull();
    expect(repo.rows.filter((r) => r.source === 'live')).toHaveLength(2);
  });

  it('shares one request between simultaneous callers and reuses it briefly', async () => {
    const { service, fetchLive, advance } = setup();
    await Promise.all([service.getCurrent(), service.getCurrent(), service.getCurrent()]);
    await service.getCurrent();
    expect(fetchLive).toHaveBeenCalledTimes(1);
    advance(6 * 60_000);
    await service.getCurrent();
    expect(fetchLive).toHaveBeenCalledTimes(2);
  });

  it('serves the last saved price as stale when the provider fails', async () => {
    const { service } = setup({
      rows: [row('GOLD', 10000, daysAgo(1)), row('SILVER', 120, daysAgo(1))],
      fetchLive: async () => { throw new Error('down'); },
    });
    const [gold] = await service.getCurrent();
    expect(gold).toMatchObject({ inrPerGram: '10000', isStale: true });
  });

  it('answers 503 when there is no real price at all, and never invents one', async () => {
    const { service } = setup({
      rows: [{ ...row('GOLD', 1, daysAgo(1)), isMock: true }],
      fetchLive: async () => { throw new Error('down'); },
    });
    await expect(service.getCurrent()).rejects.toMatchObject({ status: 503 });
  });
});

describe('history', () => {
  it('fetches only missing days and survives a missing one', async () => {
    const fetchDay = vi.fn(async (date) => {
      if (date === '2026-12-27') throw new Error('404');
      return [row('GOLD', 1, new Date(date)), row('SILVER', 1, new Date(date))];
    });
    const { service, repo } = setup({ rows: [row('GOLD', 5, daysAgo(1)), row('SILVER', 5, daysAgo(1))], fetchDay });
    expect(await service.backfill(3)).toEqual({ requested: 2, failed: 1 });
    expect(fetchDay.mock.calls.map(([d]) => d).sort()).toEqual(['2026-12-26', '2026-12-27']);
    expect(repo.rows).toHaveLength(4);
  });

  it('returns one point a day, ending with the latest live price', async () => {
    const { service } = setup({
      rows: [row('GOLD', 10, daysAgo(2)), row('GOLD', 11, daysAgo(1)), row('GOLD', 99, new Date('2026-12-28T15:00:00Z'), 'live'),
        row('GOLD', 12, daysAgo(0)), row('GOLD', 13, NOW, 'live')],
    });
    expect((await service.getDailySeries('GOLD', 30)).map((p) => [p.date, p.inrPerGram]))
      .toEqual([['2026-12-27', '10'], ['2026-12-28', '11'], ['2026-12-29', '13']]);
  });
});

describe('live providers', () => {
  const respond = (body, ok = true) => async () => ({ ok, status: ok ? 200 : 500, json: async () => body });
  const good = (url) => ({ symbol: url.includes('XAU') ? 'XAU' : 'XAG', currency: 'INR', price: 311034.768, updatedAt: '2026-12-29T09:57:23Z' });

  it('converts troy ounces to grams', async () => {
    const providers = createLiveProviders(async (url) => respond(good(url))());
    const [gold] = await providers.fetchLive();
    expect(gold).toMatchObject({ metal: 'GOLD', inrPerGram: '10000.0000', source: 'gold-api.com', isMock: false });
  });

  it.each([
    ['zero price', { price: 0 }], ['text price', { price: 'n/a' }], ['wrong symbol', { symbol: 'BTC' }],
    ['wrong currency', { currency: 'USD' }], ['bad time', { updatedAt: 'soon' }],
  ])('rejects a %s', async (_, change) => {
    await expect(createLiveProviders(async (url) => respond({ ...good(url), ...change })()).fetchLive()).rejects.toThrow();
  });
});
