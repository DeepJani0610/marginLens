import { Decimal } from 'decimal.js';
import { evaluateProduct } from '../src/pricing/engine.js';

// currentMargin is what each piece should earn at today's price, so the demo always shows a mix of risks.
const PIECES = [
  { name: 'Sample bridal necklace', metal: 'GOLD', purity: 'K22', weightGrams: '42.5', makingCharges: '58000', additionalCosts: '4500', minMarginPct: '10', targetMarginPct: '15', currentMargin: 5 },
  { name: 'Sample temple bangles, pair', metal: 'GOLD', purity: 'K22', weightGrams: '24', makingCharges: '26000', additionalCosts: '1200', minMarginPct: '10', targetMarginPct: '15', currentMargin: 7 },
  { name: 'Sample rope chain', metal: 'GOLD', purity: 'K22', weightGrams: '12', makingCharges: '9500', additionalCosts: '600', minMarginPct: '10', targetMarginPct: '16', currentMargin: 12 },
  { name: 'Sample gold coin', metal: 'GOLD', purity: 'K24', weightGrams: '10', makingCharges: '1500', additionalCosts: '300', minMarginPct: '3', targetMarginPct: '5', currentMargin: 6 },
  { name: 'Sample diamond ring', metal: 'GOLD', purity: 'K18', weightGrams: '4.2', makingCharges: '14000', additionalCosts: '38000', minMarginPct: '18', targetMarginPct: '25', currentMargin: 34 },
  { name: 'Sample daily-wear studs', metal: 'GOLD', purity: 'K18', weightGrams: '2.6', makingCharges: '4200', additionalCosts: '900', minMarginPct: '12', targetMarginPct: '18', currentMargin: 27 },
  { name: 'Sample silver anklets', metal: 'SILVER', purity: 'S925', weightGrams: '62', makingCharges: '1400', additionalCosts: '150', minMarginPct: '15', targetMarginPct: '20', currentMargin: 21 },
  { name: 'Sample silver pooja set', metal: 'SILVER', purity: 'S925', weightGrams: '240', makingCharges: '6500', additionalCosts: '800', minMarginPct: '15', targetMarginPct: '22', currentMargin: 36 },
];

/** Prices each piece from the given rates (before duty) so that it earns its intended margin. */
export function buildDemoProducts(rates, dutyPct) {
  return PIECES.map((piece) => {
    const { replacementCost } = evaluateProduct({ ...piece, sellingPrice: '1' }, rates[piece.metal], dutyPct);
    const cost = new Decimal(replacementCost);
    return {
      ...piece,
      sellingPrice: cost.div(1 - piece.currentMargin / 100).toNearest(10).toFixed(0),
      // Pretend the stock was bought when metal was a little dearer.
      purchaseCost: cost.times('1.04').toNearest(10).toFixed(0),
    };
  });
}
