import { Decimal } from 'decimal.js';
import { TROY_OUNCE_GRAMS } from '../pricing/engine.js';

const SYMBOLS = { GOLD: 'XAU', SILVER: 'XAG' };
const METALS = Object.keys(SYMBOLS);
const LIVE_SOURCE = 'gold-api.com';
const HISTORY_SOURCE = 'currency-api';

function toSnapshot(metal, pricePerOunce, pricedAt, source, isMock = false) {
  if (typeof pricePerOunce !== 'number' || !Number.isFinite(pricePerOunce) || pricePerOunce <= 0) {
    throw new Error(`${source} returned an unusable ${metal} price`);
  }
  if (Number.isNaN(pricedAt.getTime())) throw new Error(`${source} returned an unusable time`);
  return { metal, inrPerGram: new Decimal(pricePerOunce).div(TROY_OUNCE_GRAMS).toFixed(4), pricedAt, source, isMock };
}

export function createLiveProviders(fetchFn = fetch) {
  async function getJson(url) {
    const res = await fetchFn(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`${new URL(url).host} answered ${res.status}`);
    return res.json();
  }

  async function fetchHistoryRate(metal, date) {
    const code = SYMBOLS[metal].toLowerCase();
    const file = `v1/currencies/${code}.json`;
    const body = await getJson(`https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${date}/${file}`)
      .catch(() => getJson(`https://${date}.currency-api.pages.dev/${file}`));
    if (body.date !== date) throw new Error(`${HISTORY_SOURCE} returned a different day`);
    return toSnapshot(metal, body[code]?.inr, new Date(date), HISTORY_SOURCE);
  }

  return {
    isMock: false,
    historySource: HISTORY_SOURCE,
    fetchLive: () => Promise.all(METALS.map(async (metal) => {
      const body = await getJson(`https://api.gold-api.com/price/${SYMBOLS[metal]}/INR`);
      if (body.symbol !== SYMBOLS[metal] || body.currency !== 'INR') throw new Error(`${LIVE_SOURCE} returned a different price`);
      return toSnapshot(metal, body.price, new Date(body.updatedAt), LIVE_SOURCE);
    })),
    fetchDay: (date) => Promise.all(METALS.map((metal) => fetchHistoryRate(metal, date))),
  };
}

// Sample prices for offline development. Every row is flagged isMock and labelled in the UI.
export function createMockProviders(now = () => new Date()) {
  const sample = (time) => {
    const day = time.getTime() / 86_400_000;
    return [['GOLD', 340_000], ['SILVER', 4_000]].map(([metal, base]) => (
      toSnapshot(metal, base * (1 + 0.03 * Math.sin(day / 9) + 0.01 * Math.sin(day * 1.7)), time, 'mock', true)));
  };
  return {
    isMock: true,
    historySource: 'mock',
    fetchLive: async () => sample(now()),
    fetchDay: async (date) => sample(new Date(date)),
  };
}
