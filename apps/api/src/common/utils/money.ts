/**
 * Rounding rule used everywhere money is computed:
 * round half away from zero to 2 decimal places (cents).
 * The shift through exponent notation parses the decimal string directly,
 * avoiding binary floating-point drift (for example 1.005 * 100 = 100.49999...).
 */
export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const sign = value < 0 ? -1 : 1;
  const abs = Math.abs(value);
  if (abs >= 1e15) return (sign * Math.round(abs * 100)) / 100;
  const shifted = Number(`${abs}e2`);
  const rounded = Math.round(shifted);
  return sign * Number(`${rounded}e-2`);
}
