import { describe, expect, it } from 'vitest';
import { buildDemoProducts } from '../scripts/demo-products.js';
import { evaluateProduct } from '../src/pricing/engine.js';
import { productSchema } from '../src/utils/schemas.js';

describe('demo products', () => {
  it.each([['today', { GOLD: '10800', SILVER: '127' }], ['much higher prices', { GOLD: '19000', SILVER: '260' }]])(
    'are valid, labelled and cover a spread of margins at %s', (_, rates) => {
      const products = buildDemoProducts(rates, '15');
      expect(products).toHaveLength(8);
      for (const { currentMargin, ...product } of products) {
        const parsed = productSchema.parse(product);
        expect(parsed.name).toMatch(/^Sample /);
        expect(Math.abs(Number(evaluateProduct(parsed, rates[parsed.metal], '15').marginPct) - currentMargin)).toBeLessThan(0.6);
      }
    });
});
