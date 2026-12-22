import { BadRequestException } from '@nestjs/common';
import { roundMoney } from '../common/utils/money';

export interface InvoiceLineInput {
  productId?: number;
  quantity: number;
  unitPrice: number;
}

export interface CalculatedLine extends InvoiceLineInput {
  lineTotal: number;
}

export interface InvoiceTotals {
  lines: CalculatedLine[];
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  taxableAmount: number;
  taxRate: number;
  taxAmount: number;
  total: number;
}

/**
 * Pure invoice calculation with one documented rounding rule:
 * every monetary step is rounded to cents, half away from zero (roundMoney).
 *   lineTotal      = round(quantity * unitPrice)
 *   subtotal       = round(sum(lineTotals))
 *   discountAmount = round(subtotal * discountPercent / 100)
 *   taxableAmount  = round(subtotal - discountAmount)
 *   taxAmount      = round(taxableAmount * taxRate / 100)
 *   total          = round(taxableAmount + taxAmount)
 */
export function calculateInvoice(lines: InvoiceLineInput[], discountPercent = 0, taxRate = 0): InvoiceTotals {
  if (!lines || lines.length === 0) {
    throw new BadRequestException('An invoice needs at least one item');
  }
  if (!Number.isFinite(discountPercent) || discountPercent < 0 || discountPercent > 100) {
    throw new BadRequestException('Discount percent must be between 0 and 100');
  }
  if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) {
    throw new BadRequestException('Tax rate must be between 0 and 100');
  }

  const computedLines: CalculatedLine[] = lines.map((line) => {
    if (!Number.isInteger(line.quantity) || line.quantity <= 0) {
      throw new BadRequestException('Item quantity must be a positive whole number');
    }
    if (!Number.isFinite(line.unitPrice) || line.unitPrice < 0) {
      throw new BadRequestException('Item unit price cannot be negative');
    }
    return { ...line, lineTotal: roundMoney(line.quantity * line.unitPrice) };
  });

  const subtotal = roundMoney(computedLines.reduce((sum, line) => sum + line.lineTotal, 0));
  const discountAmount = roundMoney((subtotal * discountPercent) / 100);
  const taxableAmount = roundMoney(subtotal - discountAmount);
  const taxAmount = roundMoney((taxableAmount * taxRate) / 100);
  const total = roundMoney(taxableAmount + taxAmount);

  return {
    lines: computedLines,
    subtotal,
    discountPercent,
    discountAmount,
    taxableAmount,
    taxRate,
    taxAmount,
    total,
  };
}
