import { domesticRate } from '../pricing/engine.js';
import { FORECAST_METHOD } from '../pricing/forecast.js';

export async function list(req, res) {
  const { importDutyPct } = req.user.business;
  const withDuty = (rate) => domesticRate(rate, importDutyPct).toFixed(2);
  const forecasts = await req.app.locals.forecasts.getForecasts();
  res.json({
    importDutyPct,
    method: FORECAST_METHOD,
    metals: forecasts.map(({ metal, basePrice, horizons }) => ({
      metal,
      current: basePrice && withDuty(basePrice),
      horizons: horizons?.map(({ horizonDays, estimate, low, high, changePct }) => ({
        horizonDays, estimate: withDuty(estimate), low: withDuty(low), high: withDuty(high), changePct,
      })) ?? null,
    })),
  });
}
