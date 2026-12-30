const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, trailingZeroDisplay: 'stripIfInteger' });

const wholeRupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

export const formatRupees = (value) => wholeRupees.format(Number(value));
export const formatPoints = (value) => `${Number(value) > 0 ? '+' : Number(value) < 0 ? '−' : ''}${Math.abs(Number(value)).toFixed(2)} points`;
export const formatMoney = (value) => rupees.format(Number(value));
export const formatPercent = (value) => `${Number(value)}%`;
export const formatMargin = (value) => `${Number(value) < 0 ? '−' : ''}${Math.abs(Number(value)).toFixed(2)}%`;
export const formatWeight = (value) => `${Number(value)} g`;

export const METALS = { GOLD: 'Gold', SILVER: 'Silver' };
export const PURITIES = { K18: '18K', K22: '22K', K24: '24K', S925: '925' };
export const PURITIES_BY_METAL = { GOLD: ['K18', 'K22', 'K24'], SILVER: ['S925'] };

const dayMonth = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const fullDate = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const dateTime = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

// Daily prices are dated in UTC; moments are shown in the owner's own time.
export const formatDay = (date) => dayMonth.format(new Date(date));
export const formatFullDate = (date) => fullDate.format(new Date(date));
export const formatMoment = (date) => dateTime.format(new Date(date));
