export interface ReorderSourceProduct {
  id: number;
  name: string;
  sku: string;
  quantity: number;
  minQuantity: number;
  supplierId?: number | null;
  supplierName?: string | null;
}

export interface ReorderItemLine {
  productId: number;
  productName: string;
  sku: string;
  supplierId: number | null;
  supplierName: string;
  currentQuantity: number;
  minQuantity: number;
  suggestedQty: number;
}

export interface ReorderGroup {
  supplierId: number | null;
  supplierName: string;
  items: ReorderItemLine[];
}

export const UNASSIGNED_SUPPLIER = 'Unassigned supplier';

/**
 * Suggested order quantity rule: enough to reach twice the minimum quantity.
 *   suggestedQty = max(0, 2 * minQuantity - quantity)
 */
export function suggestReorderQty(quantity: number, minQuantity: number): number {
  return Math.round(Math.max(0, 2 * minQuantity - quantity));
}

/**
 * Pure grouping of low-stock products (quantity <= minQuantity) by supplier.
 * Products whose suggested quantity is 0 (for example minimum 0) are left out.
 */
export function buildReorderGroups(products: ReorderSourceProduct[]): ReorderGroup[] {
  const groups = new Map<string, ReorderGroup>();
  for (const product of products) {
    if (product.quantity > product.minQuantity) continue;
    const suggestedQty = suggestReorderQty(product.quantity, product.minQuantity);
    if (suggestedQty <= 0) continue;
    const key = product.supplierId ? `id:${product.supplierId}` : 'unassigned';
    const supplierName = product.supplierName || UNASSIGNED_SUPPLIER;
    let group = groups.get(key);
    if (!group) {
      group = { supplierId: product.supplierId ?? null, supplierName, items: [] };
      groups.set(key, group);
    }
    group.items.push({
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      supplierId: product.supplierId ?? null,
      supplierName,
      currentQuantity: product.quantity,
      minQuantity: product.minQuantity,
      suggestedQty,
    });
  }
  return Array.from(groups.values()).sort((a, b) => a.supplierName.localeCompare(b.supplierName));
}
