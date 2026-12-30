import { domesticRate, PURITIES_BY_METAL, purityRate } from '../pricing/engine.js';
import { HttpError } from '../utils/httpError.js';
import { historyQuerySchema } from '../utils/schemas.js';

export async function current(req, res) {
  const { importDutyPct } = req.user.business;
  const prices = await req.app.locals.market.getCurrent();
  res.json({
    importDutyPct,
    metals: prices.map(({ inrPerGram, ...price }) => {
      const domestic = domesticRate(inrPerGram, importDutyPct);
      return {
        ...price,
        internationalPerGram: Number(inrPerGram).toFixed(2),
        domesticPerGram: domestic.toFixed(2),
        purities: Object.fromEntries(PURITIES_BY_METAL[price.metal]
          .map((purity) => [purity, purityRate(domestic, purity).toFixed(2)])),
      };
    }),
  });
}

export async function history(req, res) {
  const query = historyQuerySchema.safeParse(req.query);
  if (!query.success) throw new HttpError(400, 'Choose gold or silver, and between 7 and 180 days');
  const { metal, days } = query.data;
  const { importDutyPct } = req.user.business;
  const series = await req.app.locals.market.getDailySeries(metal, days);
  res.json({
    metal,
    importDutyPct,
    points: series.map(({ date, inrPerGram }) => ({
      date,
      international: Number(inrPerGram).toFixed(2),
      domestic: domesticRate(inrPerGram, importDutyPct).toFixed(2),
    })),
  });
}
