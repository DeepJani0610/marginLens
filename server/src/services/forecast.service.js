import { FORECAST_METHOD, forecastPrices } from '../pricing/forecast.js';

const HISTORY_DAYS = 180;

export function createForecastService({ market, repo, now = () => new Date(), log = console.warn }) {
  let saving = Promise.resolve();

  // Keeps the first forecast of each day, so estimates can later be compared with what happened.
  async function saveOncePerDay({ metal, basePrice, horizons, isMock }) {
    const startOfDay = new Date(now().toISOString().slice(0, 10));
    if (await repo.hasSince(metal, startOfDay, isMock)) return;
    await repo.save(horizons.map(({ horizonDays, estimate, low, high }) => ({
      metal, horizonDays, basePrice, estimate, low, high, method: FORECAST_METHOD, isMock,
    })));
  }

  return {
    /** Rates are before duty. horizons is null when there is too little history. */
    async getForecasts() {
      const prices = await market.getCurrent();
      const forecasts = await Promise.all(prices.map(async ({ metal, isMock = false }) => {
        const series = await market.getDailySeries(metal, HISTORY_DAYS);
        return { metal, isMock, basePrice: series.at(-1)?.inrPerGram ?? null, horizons: forecastPrices(series) };
      }));
      saving = saving.then(async () => {
        for (const forecast of forecasts) if (forecast.horizons) await saveOncePerDay(forecast);
      }).catch((error) => log('Could not save forecasts:', error.code ?? error.message));
      await saving;
      return forecasts;
    },
  };
}
