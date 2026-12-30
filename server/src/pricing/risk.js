import { Decimal } from 'decimal.js';

/** All values are margin percentages. worstCase is the margin at the top of the forecast range. */
export function classifyRisk({ projected, worstCase, minimum, target }) {
  const margin = new Decimal(projected);
  if (margin.lt(minimum)) return { status: 'CRITICAL', reason: 'BELOW_MINIMUM' };
  if (margin.lt(target)) return { status: 'WARNING', reason: 'BELOW_TARGET' };
  if (new Decimal(worstCase).lt(minimum)) return { status: 'WARNING', reason: 'RANGE_BELOW_MINIMUM' };
  return { status: 'HEALTHY', reason: null };
}
