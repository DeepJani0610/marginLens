import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { errorHandler, notFound } from './middleware/error.js';
import { authRoutes } from './routes/auth.routes.js';
import { businessRoutes } from './routes/business.routes.js';
import { forecastRoutes } from './routes/forecast.routes.js';
import { healthRoutes } from './routes/health.routes.js';
import { insightRoutes } from './routes/insight.routes.js';
import { marginRoutes } from './routes/margin.routes.js';
import { marketRoutes } from './routes/market.routes.js';
import { productRoutes } from './routes/product.routes.js';

export function createApp({
  checkDatabase,
  market,
  forecasts,
  insights,
  clientOrigin = 'http://localhost:5173',
  authAttemptLimit = 20,
}) {
  const app = express();
  app.locals.market = market;
  app.locals.forecasts = forecasts;
  app.locals.insights = insights;
  app.use(helmet());
  app.use(cors({ origin: clientOrigin }));
  app.use(express.json({ limit: '100kb' }));
  app.use('/api/health', healthRoutes(checkDatabase));
  app.use('/api/auth', authRoutes({ attemptLimit: authAttemptLimit }));
  app.use('/api/business', businessRoutes());
  app.use('/api/products', productRoutes());
  app.use('/api/metal-prices', marketRoutes());
  app.use('/api/forecasts', forecastRoutes());
  app.use('/api/margins', marginRoutes());
  app.use('/api/insights', insightRoutes());
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
