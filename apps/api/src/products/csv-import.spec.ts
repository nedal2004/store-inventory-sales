import { parseProductCsv, PRODUCT_IMPORT_TEMPLATE } from './csv-import';

const CSV = [
  'sku,name,category,supplier,unitPrice,costPrice,quantity,minQuantity,description',
  'NEW-001,New Charger,Chargers,TechLine,12.5,7.5,40,10,New product',
  'EX-001,Existing Mouse,Mice,TechLine,14,7,20,5,Duplicate sku',
  'NEW-001,Repeated In File,Chargers,TechLine,12.5,7.5,5,2,Second line for same sku',
  'BAD-001,,Chargers,TechLine,-3,2,1.5,abc,Missing name and bad numbers',
].join('\n');

describe('parseProductCsv', () => {
  it('parses the bundled template into valid rows', () => {
    const preview = parseProductCsv(PRODUCT_IMPORT_TEMPLATE);
    expect(preview.rows.length).toBe(3);
    expect(preview.rows.every((row) => row.valid)).toBe(true);
  });

  it('flags valid, duplicate and invalid rows', () => {
    const preview = parseProductCsv(CSV, new Set(['ex-001']));

    expect(preview.summary.total).toBe(4);
    expect(preview.rows[0]).toMatchObject({ rowNumber: 2, sku: 'NEW-001', valid: true, isDuplicate: false, action: 'create' });
    expect(preview.rows[0].unitPrice).toBe(12.5);

    expect(preview.rows[1]).toMatchObject({ sku: 'EX-001', valid: true, isDuplicate: true, duplicateInFile: false, action: 'skip' });
    expect(preview.rows[2]).toMatchObject({ sku: 'NEW-001', valid: true, duplicateInFile: true, isDuplicate: true });

    expect(preview.rows[3].valid).toBe(false);
    const errorText = preview.rows[3].errors.join(' | ');
    expect(errorText).toMatch(/Name is required/);
    expect(errorText).toMatch(/unitPrice cannot be negative/);
    expect(errorText).toMatch(/quantity must be a whole number/);
    expect(errorText).toMatch(/minQuantity must be a whole number/);

    expect(preview.summary.errors).toBe(1);
    expect(preview.summary.duplicates).toBe(2);
    expect(preview.summary.newProducts).toBe(1);
  });

  it('accepts alternate header spellings and blank optional fields', () => {
    const csv = ['SKU,Name,Unit_Price,Qty', 'ALT-1,Alt Product,5.5,3'].join('\n');
    const preview = parseProductCsv(csv);
    expect(preview.rows[0].valid).toBe(true);
    expect(preview.rows[0].costPrice).toBeNull();
    expect(preview.rows[0].minQuantity).toBeNull();
    expect(preview.rows[0].quantity).toBe(3);
    expect(preview.rows[0].action).toBe('create');
  });

  it('returns an empty preview for empty input', () => {
    const preview = parseProductCsv('   ');
    expect(preview.rows).toEqual([]);
    expect(preview.summary.total).toBe(0);
  });
});
