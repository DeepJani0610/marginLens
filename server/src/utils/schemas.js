import { z } from 'zod';
import { HORIZONS } from '../pricing/forecast.js';

const text = (label, max) => z.string({ error: `${label} is required` })
  .trim().min(1, `${label} is required`).max(max, `${label} must be ${max} characters or fewer`);

const email = z.string({ error: 'Email is required' })
  .trim().toLowerCase().max(254).pipe(z.email('Enter a valid email address'));

export const registerSchema = z.object({
  businessName: text('Business name', 160),
  name: text('Your name', 120),
  email,
  // bcrypt ignores everything after 72 bytes, so longer passwords are refused.
  password: z.string({ error: 'Password is required' })
    .min(8, 'Use at least 8 characters')
    .refine((value) => Buffer.byteLength(value) <= 72, 'Password is too long'),
});

export const loginSchema = z.object({
  email,
  password: z.string({ error: 'Password is required' }).min(1, 'Password is required'),
});

// Decimals stay as strings so amounts never pass through floating point.
function decimal(label, { wholeDigits, places, positive = false }) {
  const pattern = new RegExp(`^\\d{1,${wholeDigits}}(\\.\\d{1,${places}})?$`);
  return z.union([z.string(), z.number()], { error: `${label} is required` })
    .transform((value) => String(value).trim())
    .pipe(z.string()
      .min(1, `${label} is required`)
      .regex(pattern, `${label} must be a positive number with up to ${places} decimal places`)
      .refine((value) => !positive || Number(value) > 0, `${label} must be more than 0`));
}

const money = (label, options) => decimal(label, { wholeDigits: 12, places: 2, ...options });
const percent = (label) => decimal(label, { wholeDigits: 2, places: 2 });
const blankToUndefined = (value) => (value === '' || value === null ? undefined : value);

const PURITIES = { GOLD: ['K18', 'K22', 'K24'], SILVER: ['S925'] };

export const productSchema = z.object({
  name: text('Product name', 160),
  metal: z.enum(['GOLD', 'SILVER'], { error: 'Choose gold or silver' }),
  purity: z.enum(['K18', 'K22', 'K24', 'S925'], { error: 'Choose a purity' }),
  weightGrams: decimal('Weight', { wholeDigits: 7, places: 3, positive: true }),
  purchaseCost: money('Purchase cost'),
  makingCharges: z.preprocess(blankToUndefined, money('Making charges').default('0')),
  additionalCosts: z.preprocess(blankToUndefined, money('Additional costs').default('0')),
  sellingPrice: money('Selling price', { positive: true }),
  minMarginPct: percent('Minimum margin'),
  targetMarginPct: z.preprocess(blankToUndefined, percent('Target margin').optional()),
}).transform((product) => ({
  ...product,
  targetMarginPct: product.targetMarginPct
    ?? String(Math.min(Math.round(Number(product.minMarginPct) * 100) + 500, 9999) / 100),
})).superRefine((product, context) => {
  if (!PURITIES[product.metal].includes(product.purity)) {
    context.addIssue({ code: 'custom', path: ['purity'], message: 'This purity does not match the metal' });
  }
  if (Number(product.targetMarginPct) < Number(product.minMarginPct)) {
    context.addIssue({ code: 'custom', path: ['targetMarginPct'], message: 'Target margin cannot be below the minimum' });
  }
});

export const businessSchema = z.object({ importDutyPct: percent('Import duty') });

export const historyQuerySchema = z.object({
  metal: z.enum(['GOLD', 'SILVER']),
  days: z.coerce.number().int().min(7).max(180).default(90),
});

export const horizonSchema = z.coerce.number().refine((days) => HORIZONS.includes(days)).default(30);
