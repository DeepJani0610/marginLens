import { Decimal } from 'decimal.js';
import { HttpError } from '../utils/httpError.js';

const METALS = ['GOLD', 'SILVER'];
const DAY = 86_400_000;
const REUSE_MS = 5 * 60_000;
const RETRY_MS = 30_000;
const PARALLEL_DAYS = 4;

const toDate = (time) => new Date(time).toISOString().slice(0, 10);

export function createMarketService({ repo, providers, now = () => new Date(), log = console.warn }) {
  const { isMock, historySource } = providers;
  let nextFetchAt = 0;
  let lastFetchFailed = false;
  let pending = null;

  async function refresh() {
    if (+now() < nextFetchAt) return;
    pending ??= (async () => {
      try {
        await repo.save(await providers.fetchLive());
        lastFetchFailed = false;
      } catch (error) {
        lastFetchFailed = true;
        log('Live price update failed:', error.message);
      }
      nextFetchAt = +now() + (lastFetchFailed ? RETRY_MS : REUSE_MS);
    })().finally(() => { pending = null; });
    await pending;
  }

  /** One point per day: the daily source where it exists, otherwise that day's last live price. Today is always the latest. */
  async function getDailySeries(metal, days) {
    const today = toDate(now());
    const rows = await repo.findSince(metal, new Date(Date.parse(today) - days * DAY), isMock);
    const byDate = new Map();
    for (const row of rows) {
      const date = toDate(row.pricedAt);
      const saved = byDate.get(date);
      if (!saved || date === today || saved.source !== historySource) byDate.set(date, row);
    }
    return [...byDate].map(([date, row]) => ({ date, inrPerGram: row.inrPerGram.toString() }));
  }

  function changeSince(series, price, days) {
    const target = toDate(Date.parse(toDate(now())) - days * DAY);
    // Allow a few missing days before the target, but never compare with a far older price.
    const oldest = toDate(Date.parse(target) - 3 * DAY);
    const past = series.findLast(({ date }) => date <= target && date >= oldest);
    return past ? new Decimal(price).div(past.inrPerGram).minus(1).times(100).toFixed(2) : null;
  }

  return {
    getDailySeries,

    async getCurrent() {
      await refresh();
      return Promise.all(METALS.map(async (metal) => {
        const latest = await repo.findLatest(metal, isMock);
        if (!latest) throw new HttpError(503, 'Metal prices are unavailable right now. Try again in a minute.');
        const series = await getDailySeries(metal, 34);
        const inrPerGram = latest.inrPerGram.toString();
        return {
          metal,
          inrPerGram,
          source: latest.source,
          pricedAt: latest.pricedAt,
          isMock: latest.isMock,
          isStale: lastFetchFailed,
          changes: {
            day: changeSince(series, inrPerGram, 1),
            week: changeSince(series, inrPerGram, 7),
            month: changeSince(series, inrPerGram, 30),
          },
        };
      }));
    },

    /** Latest saved rates without contacting a provider. A metal with no price is null. */
    async getSavedRates() {
      const rows = await Promise.all(METALS.map((metal) => repo.findLatest(metal, isMock)));
      return Object.fromEntries(METALS.map((metal, i) => [metal, rows[i]?.inrPerGram.toString() ?? null]));
    },

    async backfill(days) {
      const today = Date.parse(toDate(now()));
      const saved = await Promise.all(METALS.map(async (metal) => {
        const rows = await repo.findSince(metal, new Date(today - days * DAY), isMock);
        return new Set(rows.filter((r) => r.source === historySource).map((r) => toDate(r.pricedAt)));
      }));
      const missing = Array.from({ length: days }, (_, i) => toDate(today - (i + 1) * DAY))
        .filter((date) => !saved.every((dates) => dates.has(date)));
      const queue = [...missing];
      let failed = 0;
      await Promise.all(Array.from({ length: PARALLEL_DAYS }, async () => {
        while (queue.length > 0) {
          const date = queue.shift();
          try {
            await repo.save(await providers.fetchDay(date));
          } catch {
            failed += 1;
          }
        }
      }));
      return { requested: missing.length, failed };
    },
  };
}
