import { getMargins } from '../services/margin.service.js';
import { readHorizon } from '../utils/horizon.js';

const respondWith = (method) => async (req, res) => {
  const services = req.app.locals;
  const margins = await getMargins(services, req.user, readHorizon(req.query));
  const forecasts = await services.forecasts.getForecasts();
  res.json(await services.insights[method](margins, forecasts, req.user.businessId));
};

export const read = respondWith('read');
export const generate = respondWith('generate');
