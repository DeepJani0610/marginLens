// Creates a demo business with sample products. It never touches any other account.
//   npm run demo             create it
//   npm run demo -- --reset  delete the demo business and create it again
import { randomBytes } from 'node:crypto';
import { prisma } from '../src/config/prisma.js';
import { register } from '../src/services/auth.service.js';
import { marketRepository } from '../src/services/market.repository.js';
import { createMarketService } from '../src/services/market.service.js';
import { createLiveProviders } from '../src/services/priceProviders.js';
import { createProduct } from '../src/services/product.service.js';
import { productSchema } from '../src/utils/schemas.js';
import { buildDemoProducts } from './demo-products.js';

const EMAIL = 'demo@marginlens.test';
const BUSINESS_NAME = 'Demo Jewellers (sample data)';

async function main() {
  const existing = await prisma.user.findUnique({ where: { email: EMAIL }, include: { business: true } });
  if (existing && !process.argv.includes('--reset')) {
    console.log(`The demo account ${EMAIL} already exists. To delete it and start again: npm run demo -- --reset`);
    return;
  }

  // Check for prices before deleting anything.
  const market = createMarketService({ repo: marketRepository, providers: createLiveProviders() });
  await market.getCurrent();
  const rates = await market.getSavedRates();

  if (existing) await prisma.business.delete({ where: { id: existing.businessId } });

  const password = process.env.DEMO_PASSWORD?.trim() || `demo-${randomBytes(4).toString('hex')}`;
  const { user } = await register({ businessName: BUSINESS_NAME, name: 'Demo Owner', email: EMAIL, password });
  const owner = { businessId: user.business.id, business: user.business };
  const products = buildDemoProducts(rates, user.business.importDutyPct);
  // Added in reverse, because the product list shows the newest first.
  for (const product of products.toReversed()) await createProduct(owner, productSchema.parse(product), market);

  console.log(`Created ${BUSINESS_NAME} with ${products.length} sample products.\n  Email:    ${EMAIL}\n  Password: ${password}`);
}

try {
  await main();
} catch (error) {
  console.error('Could not create the demo account:', error.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
