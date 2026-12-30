import { describe, expect, it } from 'vitest';
import { domesticRate, evaluateProduct, purityRate } from '../src/pricing/engine.js';

const ring = {
  purity: 'K22', weightGrams: '10', purchaseCost: '1', makingCharges: '9000',
  additionalCosts: '500', sellingPrice: '150000', targetMarginPct: '20',
};

describe('pricing engine', () => {
  it('adds import duty, then purity', () => {
    expect(domesticRate('10000', '15').toString()).toBe('11500');
    expect(purityRate(domesticRate('10000', '15'), 'K18').toString()).toBe('8625');
  });

  it('works through a 22K ring', () => {
    // 11,500 x 0.916 x 10 g = 1,05,340, plus 9,500 = 1,14,840. Margin 35,160 / 1,50,000.
    expect(evaluateProduct(ring, '10000', '15')).toEqual({
      metalRate: '11500.00', metalValue: '105340.00', replacementCost: '114840.00',
      marginPct: '23.44', suggestedPrice: '143550',
    });
  });

  it('handles silver', () => {
    const anklet = { ...ring, purity: 'S925', weightGrams: '60', makingCharges: '0', additionalCosts: '0', sellingPrice: '12500' };
    expect(evaluateProduct(anklet, '100', '0')).toMatchObject({ metalValue: '5550.00', marginPct: '55.60' });
  });

  it('ignores the historical purchase cost', () => {
    expect(evaluateProduct({ ...ring, purchaseCost: '999999' }, '10000', '15')).toEqual(evaluateProduct(ring, '10000', '15'));
  });

  it('gives a negative margin when the price is below cost', () => {
    expect(evaluateProduct({ ...ring, sellingPrice: '100000' }, '10000', '15').marginPct).toBe('-14.84');
  });

  it('suggests a price that really reaches the target', () => {
    const { suggestedPrice } = evaluateProduct({ ...ring, targetMarginPct: '17.35' }, '9876.5432', '15');
    const result = evaluateProduct({ ...ring, sellingPrice: suggestedPrice }, '9876.5432', '15');
    expect(Number(result.marginPct)).toBeGreaterThanOrEqual(17.35);
    expect(Number(result.marginPct)).toBeLessThan(17.36);
  });
});
