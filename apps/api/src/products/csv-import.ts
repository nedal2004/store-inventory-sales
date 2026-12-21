import { parse } from 'csv-parse/sync';

export interface ParsedProductRow {
  rowNumber: number;
  sku: string;
  name: string;
  description: string | null;
  categoryName: string | null;
  supplierName: string | null;
  unitPrice: number | null;
  costPrice: number | null;
  quantity: number | null;
  minQuantity: number | null;
}

export interface CsvPreviewRow extends ParsedProductRow {
  valid: boolean;
  isDuplicate: boolean;
  duplicateInFile: boolean;
  errors: string[];
  action: 'create' | 'update' | 'skip' | 'error';
}

export interface CsvPreview {
  rows: CsvPreviewRow[];
  summary: { total: number; valid: number; duplicates: number; errors: number; newProducts: number };
}

export const PRODUCT_IMPORT_TEMPLATE = [
  'sku,name,category,supplier,unitPrice,costPrice,quantity,minQuantity,description',
  'IMP-001,Fast USB-C Charger 20W,Chargers & Cables,TechLine Imports,12.5,7.5,40,10,20W USB-C wall charger',
  'IMP-002,Clear Phone Case iPhone 15,Phone Cases,Gaza Mobile Supply,7,3,35,10,Transparent protective case',
  'IMP-003,Bluetooth Earbuds,Audio,SoundHub Distribution,32,19,9,6,Wireless earbuds with charging case',
].join('\n') + '\n';

function normalizeRecord(record: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(record)) {
    out[String(key).trim().toLowerCase()] = value === undefined || value === null ? '' : String(value).trim();
  }
  return out;
}

function parseDecimal(raw: string, label: string, required: boolean, errors: string[]): number | null {
  if (raw === undefined || raw === '') {
    if (required) errors.push(`${label} is required`);
    return null;
  }
  const value = Number(raw);
  if (!Number.isFinite(value)) {
    errors.push(`${label} must be a number`);
    return null;
  }
  if (value < 0) {
    errors.push(`${label} cannot be negative`);
    return null;
  }
  return value;
}

function parseInteger(raw: string, label: string, required: boolean, errors: string[]): number | null {
  if (raw === undefined || raw === '') {
    if (required) errors.push(`${label} is required`);
    return null;
  }
  const value = Number(raw);
  if (!Number.isFinite(value) || !Number.isInteger(value)) {
    errors.push(`${label} must be a whole number`);
    return null;
  }
  if (value < 0) {
    errors.push(`${label} cannot be negative`);
    return null;
  }
  return value;
}

/**
 * Pure CSV parser + validator for the product import.
 * Expected columns: sku, name, category, supplier, unitPrice, costPrice, quantity, minQuantity, description.
 * Header names are matched case-insensitively; unit_price / cost_price / qty / min_quantity are also accepted.
 */
export function parseProductCsv(csv: string, existingSkus: Set<string> = new Set()): CsvPreview {
  const text = (csv || '').replace(/^\uFEFF/, '').trim();
  if (!text) return { rows: [], summary: { total: 0, valid: 0, duplicates: 0, errors: 0, newProducts: 0 } };

  let records: Record<string, unknown>[];
  try {
    records = parse(text, { columns: true, skip_empty_lines: true, trim: true, relax_column_count: true }) as Record<string, unknown>[];
  } catch (error) {
    throw new Error(`Could not parse CSV: ${(error as Error).message}`);
  }

  const existing = new Set(Array.from(existingSkus).map((sku) => sku.toLowerCase()));
  const seenInFile = new Set<string>();
  const rows: CsvPreviewRow[] = [];

  records.forEach((raw, index) => {
    const rec = normalizeRecord(raw);
    const errors: string[] = [];
    const sku = rec['sku'] || '';
    const name = rec['name'] || '';
    if (!sku) errors.push('SKU is required');
    if (!name) errors.push('Name is required');

    const unitPrice = parseDecimal(rec['unitprice'] ?? rec['unit_price'] ?? '', 'unitPrice', true, errors);
    const costPrice = parseDecimal(rec['costprice'] ?? rec['cost_price'] ?? '', 'costPrice', false, errors);
    const quantity = parseInteger(rec['quantity'] ?? rec['qty'] ?? '', 'quantity', true, errors);
    const minQuantity = parseInteger(rec['minquantity'] ?? rec['min_quantity'] ?? '', 'minQuantity', false, errors);

    const skuKey = sku.toLowerCase();
    const duplicateInFile = Boolean(skuKey) && seenInFile.has(skuKey);
    const isDuplicate = Boolean(skuKey) && (existing.has(skuKey) || duplicateInFile);
    if (skuKey) seenInFile.add(skuKey);

    const valid = errors.length === 0;
    const action: CsvPreviewRow['action'] = !valid ? 'error' : isDuplicate ? 'skip' : 'create';

    rows.push({
      rowNumber: index + 2,
      sku,
      name,
      description: rec['description'] || null,
      categoryName: rec['category'] || null,
      supplierName: rec['supplier'] || null,
      unitPrice,
      costPrice,
      quantity,
      minQuantity,
      valid,
      isDuplicate,
      duplicateInFile,
      errors,
      action,
    });
  });

  const validCount = rows.filter((row) => row.valid).length;
  const duplicates = rows.filter((row) => row.valid && row.isDuplicate).length;
  const errorCount = rows.filter((row) => !row.valid).length;
  return {
    rows,
    summary: { total: rows.length, valid: validCount, duplicates, errors: errorCount, newProducts: validCount - duplicates },
  };
}
