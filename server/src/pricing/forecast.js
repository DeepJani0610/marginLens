export const HORIZONS = [7, 15, 30];
export const FORECAST_METHOD = 'damped-trend-90d';

const WINDOW_DAYS = 90;
const MIN_POINTS = 30;
const DAMPING = 0.9;
const Z_80 = 1.2816; // 80% of a normal distribution lies within this many standard deviations
const DAY = 86_400_000;

/**
 * Continues the recent average daily move, fading by 10% a day, because metal trends
 * rarely persist. The range comes from recent day-to-day volatility and grows with the
 * square root of time. This is statistics, not money, so plain numbers are precise enough.
 */
export function forecastPrices(series, horizons = HORIZONS) {
  const points = series.slice(-WINDOW_DAYS).map(({ date, inrPerGram }) => ({
    day: Date.parse(date) / DAY,
    log: Math.log(Number(inrPerGram)),
  }));
  if (points.length < MIN_POINTS) return null;

  const first = points[0];
  const last = points.at(-1);
  const drift = (last.log - first.log) / (last.day - first.day);
  // Each move is scaled by the days it spans, so a missing day does not look like a jump.
  const variance = points.slice(1).reduce((sum, point, i) => {
    const days = point.day - points[i].day;
    return sum + (point.log - points[i].log - drift * days) ** 2 / days;
  }, 0) / (points.length - 2);

  const base = Math.exp(last.log);
  return horizons.map((horizonDays) => {
    const fadedDays = (DAMPING * (1 - DAMPING ** horizonDays)) / (1 - DAMPING);
    const move = drift * fadedDays;
    const spread = Z_80 * Math.sqrt(variance * horizonDays);
    return {
      horizonDays,
      estimate: (base * Math.exp(move)).toFixed(4),
      low: (base * Math.exp(move - spread)).toFixed(4),
      high: (base * Math.exp(move + spread)).toFixed(4),
      changePct: ((Math.exp(move) - 1) * 100).toFixed(2),
    };
  });
}
