import { Decimal } from 'decimal.js';

export const TROY_OUNCE_GRAMS = '31.1034768';
export const PURITY_FACTORS = { K18: '0.750', K22: '0.916', K24: '0.999', S925: '0.925' };
export const PURITIES_BY_METAL = { GOLD: ['K18', 'K22', 'K24'], SILVER: ['S925'] };

/** International rate per fine gram plus import duty. */
export function domesticRate(inrPerGram, dutyPct) {
  return new Decimal(inrPerGram).times(new Decimal(dutyPct).div(100).plus(1));
}

export function purityRate(domestic, purity) {
  return new Decimal(domestic).times(PURITY_FACTORS[purity]);
}

/**
 * What the product would cost to replace at this rate, and the margin that leaves.
 * The same function serves current and forecast rates. Purchase cost is history,
 * so it is deliberately not used. Rounding happens only on the way out.
 */
export function evaluateProduct(product, inrPerGram, dutyPct) {
  const rate = domesticRate(inrPerGram, dutyPct);
  const metalValue = purityRate(rate, product.purity).times(product.weightGrams);
  const replacementCost = metalValue.plus(product.makingCharges).plus(product.additionalCosts);
  const price = new Decimal(product.sellingPrice);
  const targetShare = new Decimal(1).minus(new Decimal(product.targetMarginPct).div(100));
  return {
    metalRate: rate.toFixed(2),
    metalValue: metalValue.toFixed(2),
    replacementCost: replacementCost.toFixed(2),
    marginPct: price.minus(replacementCost).div(price).times(100).toFixed(2),
    // Rounded up to a whole rupee so the target is always met.
    suggestedPrice: replacementCost.div(targetShare).toFixed(0, Decimal.ROUND_UP),
  };
}
