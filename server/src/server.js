import { createApp } from './app.js';
import { loadEnv } from './config/env.js';
import { prisma } from './config/prisma.js';
import { forecastRepository } from './services/forecast.repository.js';
import { createForecastService } from './services/forecast.service.js';
import { createGemini } from './services/gemini.js';
import { createInsightService } from './services/insight.service.js';
import { marketRepository } from './services/market.repository.js';
import { createMarketService } from './services/market.service.js';
import { createLiveProviders, createMockProviders } from './services/priceProviders.js';

const HISTORY_DAYS = 180;
const { port, clientOrigin, mockMarketData, geminiApiKey, geminiModels } = loadEnv();
const market = createMarketService({
  repo: marketRepository,
  providers: mockMarketData ? createMockProviders() : createLiveProviders(),
});
const forecasts = createForecastService({ market, repo: forecastRepository });
const insights = createInsightService({
  ai: geminiApiKey ? createGemini({ apiKey: geminiApiKey, models: geminiModels }) : null,
});
const app = createApp({ clientOrigin, market, forecasts, insights, checkDatabase: () => prisma.$queryRaw`SELECT 1` });

async function updateMarketData() {
  try {
    await market.getCurrent().catch(() => {});
    const { requested, failed } = await market.backfill(HISTORY_DAYS);
    if (requested > 0) console.log(`Price history: ${requested - failed} days added, ${failed} unavailable`);
  } catch (error) {
    console.error('Price history update failed:', error.code ?? error.message);
  }
}

const server = app.listen(port, (error) => {
  if (error) {
    console.error(`Could not start on port ${port}: ${error.code}`);
    process.exit(1);
  }
  console.log(`MarginLens API on http://localhost:${port}`);
  if (mockMarketData) console.log('Using SAMPLE metal prices (MARKET_DATA_MODE=mock)');
  updateMarketData();
  setInterval(updateMarketData, 60 * 60_000).unref();
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  }));
}
