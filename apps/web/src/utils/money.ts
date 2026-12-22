export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const sign = value < 0 ? -1 : 1;
  const abs = Math.abs(value);
  if (abs >= 1e15) return (sign * Math.round(abs * 100)) / 100;
  const rounded = Math.round(Number(`${abs}e2`));
  return sign * Number(`${rounded}e-2`);
}

export function calculateTotals(
  lines: { quantity: number; unitPrice: number }[],
  discountPercent: number,
  taxRate: number,
) {
  const computed = lines.map((line) => ({ ...line, lineTotal: roundMoney(line.quantity * line.unitPrice) }));
  const subtotal = roundMoney(computed.reduce((sum, line) => sum + line.lineTotal, 0));
  const discountAmount = roundMoney((subtotal * discountPercent) / 100);
  const taxableAmount = roundMoney(subtotal - discountAmount);
  const taxAmount = roundMoney((taxableAmount * taxRate) / 100);
  const total = roundMoney(taxableAmount + taxAmount);
  return { lines: computed, subtotal, discountAmount, taxableAmount, taxAmount, total };
}
