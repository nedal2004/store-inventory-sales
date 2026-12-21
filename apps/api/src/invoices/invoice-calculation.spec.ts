import { BadRequestException } from '@nestjs/common';
import { roundMoney } from '../common/utils/money';
import { calculateInvoice } from './invoice-calculation';

describe('roundMoney', () => {
  it('rounds half away from zero to cents', () => {
    expect(roundMoney(1.005)).toBe(1.01);
    expect(roundMoney(2.675)).toBe(2.68);
    expect(roundMoney(-1.005)).toBe(-1.01);
    expect(roundMoney(0.1 + 0.2)).toBe(0.3);
    expect(roundMoney(10)).toBe(10);
  });
});

describe('calculateInvoice', () => {
  it('computes line totals, subtotal, discount, tax and total', () => {
    const totals = calculateInvoice(
      [
        { productId: 1, quantity: 2, unitPrice: 10.5 },
        { productId: 2, quantity: 4, unitPrice: 3.25 },
      ],
      10,
      5,
    );
    expect(totals.lines[0].lineTotal).toBe(21);
    expect(totals.lines[1].lineTotal).toBe(13);
    expect(totals.subtotal).toBe(34);
    expect(totals.discountAmount).toBe(3.4);
    expect(totals.taxableAmount).toBe(30.6);
    expect(totals.taxAmount).toBe(1.53);
    expect(totals.total).toBe(32.13);
  });

  it('rounds every monetary step to cents', () => {
    const totals = calculateInvoice([{ quantity: 3, unitPrice: 0.335 }], 0, 0);
    expect(totals.lines[0].lineTotal).toBe(1.01);
    expect(totals.subtotal).toBe(1.01);
    expect(totals.total).toBe(1.01);
  });

  it('works with zero discount and zero tax defaults', () => {
    const totals = calculateInvoice([{ quantity: 1, unitPrice: 12.5 }]);
    expect(totals.subtotal).toBe(12.5);
    expect(totals.discountAmount).toBe(0);
    expect(totals.taxAmount).toBe(0);
    expect(totals.total).toBe(12.5);
  });

  it('rejects empty invoices, invalid quantities, negative prices and out-of-range rates', () => {
    expect(() => calculateInvoice([], 0, 0)).toThrow(BadRequestException);
    expect(() => calculateInvoice([{ quantity: 0, unitPrice: 5 }])).toThrow(BadRequestException);
    expect(() => calculateInvoice([{ quantity: 1.5, unitPrice: 5 }])).toThrow(BadRequestException);
    expect(() => calculateInvoice([{ quantity: 1, unitPrice: -1 }])).toThrow(BadRequestException);
    expect(() => calculateInvoice([{ quantity: 1, unitPrice: 5 }], 120, 0)).toThrow(BadRequestException);
    expect(() => calculateInvoice([{ quantity: 1, unitPrice: 5 }], 0, -5)).toThrow(BadRequestException);
  });
});
