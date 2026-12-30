import { describe, expect, it, vi } from 'vitest';
import { forecastPrices } from '../src/pricing/forecast.js';
import { classifyRisk } from '../src/pricing/risk.js';
import { createForecastService } from '../src/services/forecast.service.js';

const day = (i) => new Date(Date.UTC(2026, 8, 1 + i)).toISOString().slice(0, 10);
const series = (n, price) => Array.from({ length: n }, (_, i) => ({ date: day(i), inrPerGram: String(price(i)) }));
const wobble = (i) => 10000 * (1 + (i % 2 ? 0.01 : 0));

describe('forecastPrices', () => {
  it('keeps a flat price flat with no range', () => {
    for (const f of forecastPrices(series(60, () => 10000), [7, 15, 30])) {
      expect(f).toMatchObject({ estimate: '10000.0000', low: '10000.0000', high: '10000.0000', changePct: '0.00' });
    }
  });

  it('follows a trend by less than simply extending it', () => {
    const rising = forecastPrices(series(60, (i) => 10000 * 1.002 ** i), [30])[0];
    const last = 10000 * 1.002 ** 59;
    expect(Number(rising.estimate)).toBeGreaterThan(last);
    expect(Number(rising.estimate)).toBeLessThan(last * 1.002 ** 30);
    expect(Number(forecastPrices(series(60, (i) => 10000 * 0.998 ** i), [30])[0].changePct)).toBeLessThan(0);
  });

  it('widens the range with time, around the estimate', () => {
    const [week, , month] = forecastPrices(series(60, wobble), [7, 15, 30]);
    const width = (f) => Number(f.high) - Number(f.low);
    expect(width(month)).toBeGreaterThan(width(week));
    expect(Number(week.low)).toBeLessThan(Number(week.estimate));
    expect(Number(week.high)).toBeGreaterThan(Number(week.estimate));
  });

  it('does not mistake missing days for extra volatility', () => {
    const full = series(61, (i) => 10000 * 1.002 ** i);
    const gappy = full.filter((_, i) => i % 5 !== 3);
    expect(gappy.at(-1)).toEqual(full.at(-1));
    expect(forecastPrices(gappy, [30])).toEqual(forecastPrices(full, [30]));
  });

  it('declines to forecast from under 30 days of prices', () => {
    expect(forecastPrices(series(29, wobble), [7])).toBeNull();
    expect(forecastPrices([], [7])).toBeNull();
  });
});

describe('classifyRisk', () => {
  const rule = (projected, worstCase) => classifyRisk({ projected, worstCase, minimum: '10', target: '15' });
  it.each([
    ['9.99', '5', 'CRITICAL', 'BELOW_MINIMUM'],
    ['10.00', '10.00', 'WARNING', 'BELOW_TARGET'],
    ['14.99', '12', 'WARNING', 'BELOW_TARGET'],
    ['15.00', '10.00', 'HEALTHY', null],
    ['18', '9.99', 'WARNING', 'RANGE_BELOW_MINIMUM'],
    ['-3', '-9', 'CRITICAL', 'BELOW_MINIMUM'],
  ])('projected %s, top of range %s is %s', (projected, worstCase, status, reason) => {
    expect(rule(projected, worstCase)).toEqual({ status, reason });
  });
});

describe('forecast service', () => {
  function setup(length) {
    const saved = [];
    const market = {
      getCurrent: async () => ['GOLD', 'SILVER'].map((metal) => ({ metal, isMock: false, isStale: false })),
      getDailySeries: async (metal) => (metal === 'GOLD' ? series(length, wobble) : []),
    };
    const repo = { hasSince: vi.fn(async () => saved.length > 0), save: async (rows) => { saved.push(...rows); } };
    return { saved, service: createForecastService({ market, repo, now: () => new Date('2026-12-29T10:00:00Z') }) };
  }

  it('returns three horizons and saves one set a day', async () => {
    const { saved, service } = setup(60);
    const [gold, silver] = await service.getForecasts();
    await service.getForecasts();
    expect(gold.horizons.map((h) => h.horizonDays)).toEqual([7, 15, 30]);
    expect(silver.horizons).toBeNull();
    expect(saved).toHaveLength(3);
    expect(saved[0]).toMatchObject({ metal: 'GOLD', horizonDays: 7, isMock: false });
  });

  it('still answers when saving fails', async () => {
    const { service } = setup(60);
    const failing = createForecastService({
      market: { getCurrent: async () => [{ metal: 'GOLD' }], getDailySeries: async () => series(60, wobble) },
      repo: { hasSince: async () => { throw new Error('db'); }, save: async () => {} }, log: () => {},
    });
    expect((await failing.getForecasts())[0].horizons).toHaveLength(3);
    expect(service).toBeTruthy();
  });
});
