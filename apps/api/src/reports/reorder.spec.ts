import { buildReorderGroups, suggestReorderQty, UNASSIGNED_SUPPLIER } from './reorder';

describe('suggestReorderQty', () => {
  it('suggests enough to reach twice the minimum', () => {
    expect(suggestReorderQty(0, 5)).toBe(10);
    expect(suggestReorderQty(2, 5)).toBe(8);
    expect(suggestReorderQty(5, 5)).toBe(5);
  });

  it('never suggests a negative quantity and returns 0 above the minimum', () => {
    expect(suggestReorderQty(6, 5)).toBe(0);
    expect(suggestReorderQty(0, 0)).toBe(0);
    expect(suggestReorderQty(100, 5)).toBe(0);
  });
});

describe('buildReorderGroups', () => {
  it('groups low and out-of-stock products by supplier with suggested quantities', () => {
    const groups = buildReorderGroups([
      { id: 1, name: 'Charger', sku: 'CH-1', quantity: 2, minQuantity: 5, supplierId: 10, supplierName: 'TechLine' },
      { id: 2, name: 'Cable', sku: 'CB-1', quantity: 0, minQuantity: 10, supplierId: 10, supplierName: 'TechLine' },
      { id: 3, name: 'Mouse', sku: 'MS-1', quantity: 4, minQuantity: 4, supplierId: 20, supplierName: 'DeskPro' },
      { id: 4, name: 'Healthy', sku: 'HD-1', quantity: 30, minQuantity: 5, supplierId: 10, supplierName: 'TechLine' },
      { id: 5, name: 'No supplier', sku: 'NS-1', quantity: 0, minQuantity: 3, supplierId: null, supplierName: null },
    ]);

    expect(groups).toHaveLength(3);
    const tech = groups.find((g) => g.supplierId === 10);
    expect(tech.supplierName).toBe('TechLine');
    expect(tech.items.map((i) => [i.sku, i.suggestedQty])).toEqual([
      ['CH-1', 8],
      ['CB-1', 20],
    ]);
    const desk = groups.find((g) => g.supplierId === 20);
    expect(desk.items[0].suggestedQty).toBe(4);
    const unassigned = groups.find((g) => g.supplierId === null);
    expect(unassigned.supplierName).toBe(UNASSIGNED_SUPPLIER);
    expect(unassigned.items[0].suggestedQty).toBe(6);
  });

  it('skips products that are healthy or whose suggested quantity is zero', () => {
    expect(
      buildReorderGroups([
        { id: 1, name: 'A', sku: 'A', quantity: 10, minQuantity: 2, supplierId: 1, supplierName: 'S' },
        { id: 2, name: 'B', sku: 'B', quantity: 0, minQuantity: 0, supplierId: 1, supplierName: 'S' },
      ]),
    ).toEqual([]);
  });
});
