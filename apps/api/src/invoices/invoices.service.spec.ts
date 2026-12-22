import { ConflictException } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { Role } from '../common/enums/role.enum';
import { ENTITIES, Customer, Invoice, InvoiceItem, Product, StockMovement, User } from '../database/entities';
import { InvoicesService } from './invoices.service';

describe('InvoicesService (SQLite in-memory)', () => {
  let ds: DataSource;
  let service: InvoicesService;
  let productRepo: Repository<Product>;
  let invoiceRepo: Repository<Invoice>;
  let itemRepo: Repository<InvoiceItem>;
  let movementRepo: Repository<StockMovement>;
  let customerRepo: Repository<Customer>;
  let cashier: User;
  let admin: User;
  let notifyLowStock: jest.Mock;

  beforeEach(async () => {
    ds = new DataSource({ type: 'better-sqlite3', database: ':memory:', entities: ENTITIES, synchronize: true });
    await ds.initialize();
    productRepo = ds.getRepository(Product);
    invoiceRepo = ds.getRepository(Invoice);
    itemRepo = ds.getRepository(InvoiceItem);
    movementRepo = ds.getRepository(StockMovement);
    customerRepo = ds.getRepository(Customer);
    const userRepo = ds.getRepository(User);
    admin = await userRepo.save(userRepo.create({ name: 'Admin', email: 'admin@test.local', passwordHash: 'x', role: Role.ADMIN, isActive: true }));
    cashier = await userRepo.save(userRepo.create({ name: 'Cashier', email: 'cashier@test.local', passwordHash: 'x', role: Role.CASHIER, isActive: true }));

    const exchange: any = {
      getRate: jest.fn().mockResolvedValue({ base: 'USD', quote: 'ILS', rate: 3.7, fetchedAt: '2026-12-21T10:00:00.000Z', stale: false, source: 'test' }),
    };
    notifyLowStock = jest.fn().mockResolvedValue(undefined);
    const notifications: any = { notifyLowStock };
    const activity: any = { log: jest.fn().mockResolvedValue(undefined) };
    const mail: any = { sendInvoiceEmail: jest.fn().mockResolvedValue({ simulated: true }) };
    service = new InvoicesService(ds, invoiceRepo, itemRepo, productRepo, movementRepo, customerRepo, exchange, notifications, activity, mail);
  });

  afterEach(async () => {
    if (ds && ds.isInitialized) await ds.destroy();
  });

  async function addProduct(overrides: Partial<Product>): Promise<Product> {
    return productRepo.save(
      productRepo.create({
        sku: `SKU-${Math.random().toString(36).slice(2, 7)}`,
        name: 'Test product',
        unitPrice: 10,
        costPrice: 5,
        quantity: 10,
        minQuantity: 3,
        isActive: true,
        ...overrides,
      }),
    );
  }

  it('creates an invoice with totals, item snapshots, stock decrement and movements', async () => {
    const a = await addProduct({ sku: 'A-1', name: 'Charger', unitPrice: 10.5, quantity: 20, minQuantity: 5 });
    const b = await addProduct({ sku: 'B-1', name: 'Cable', unitPrice: 3.25, quantity: 10, minQuantity: 2 });
    const customer = await customerRepo.save(customerRepo.create({ name: 'Test Customer', phone: '0599000000', email: 'c@test.local' }));

    const invoice: any = await service.create(
      { id: cashier.id, name: 'Cashier', role: 'CASHIER' },
      { customerId: customer.id, items: [{ productId: a.id, quantity: 2 }, { productId: b.id, quantity: 4 }], discountPercent: 10, taxRate: 5, paymentMethod: 'CASH' } as any,
    );

    expect(invoice.status).toBe('COMPLETED');
    expect(invoice.subtotal).toBe(34);
    expect(invoice.discountAmount).toBe(3.4);
    expect(invoice.taxableAmount).toBeUndefined();
    expect(invoice.taxAmount).toBe(1.53);
    expect(invoice.total).toBe(32.13);
    expect(invoice.items).toHaveLength(2);

    const itemA = invoice.items.find((i: InvoiceItem) => i.productId === a.id);
    expect(itemA.productName).toBe('Charger');
    expect(itemA.unitPrice).toBe(10.5);
    expect(itemA.lineTotal).toBe(21);

    expect((await productRepo.findOneBy({ id: a.id })).quantity).toBe(18);
    expect((await productRepo.findOneBy({ id: b.id })).quantity).toBe(6);

    const movements = await movementRepo.find({ where: { invoiceId: invoice.id } });
    expect(movements).toHaveLength(2);
    expect(movements.every((m) => m.type === 'SALE')).toBe(true);
    expect(movements.reduce((sum, m) => sum + m.quantity, 0)).toBe(-6);
    expect(invoice.customer.id).toBe(customer.id);
    expect(invoice.user.id).toBe(cashier.id);
    expect(invoice.exchangeRate).toBe(3.7);
  });

  it('rejects a sale above available stock with 409 and changes nothing', async () => {
    const product = await addProduct({ quantity: 5, unitPrice: 8 });
    const before = await invoiceRepo.count();

    await expect(
      service.create({ id: cashier.id }, { items: [{ productId: product.id, quantity: 6 }] } as any),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(await invoiceRepo.count()).toBe(before);
    expect((await productRepo.findOneBy({ id: product.id })).quantity).toBe(5);
    expect(await movementRepo.count()).toBe(0);
    expect(notifyLowStock).not.toHaveBeenCalled();
  });

  it('aggregates duplicate product lines before checking stock', async () => {
    const product = await addProduct({ quantity: 4, unitPrice: 2 });
    await expect(
      service.create({ id: cashier.id }, {
        items: [{ productId: product.id, quantity: 3 }, { productId: product.id, quantity: 2 }],
      } as any),
    ).rejects.toBeInstanceOf(ConflictException);
    expect((await productRepo.findOneBy({ id: product.id })).quantity).toBe(4);
  });

  it('notifies admins when a sale pushes a product to or below its minimum', async () => {
    const product = await addProduct({ quantity: 5, minQuantity: 2, unitPrice: 5 });
    await service.create({ id: cashier.id }, { items: [{ productId: product.id, quantity: 3 }] } as any);
    expect(notifyLowStock).toHaveBeenCalledWith([expect.objectContaining({ id: product.id, quantity: 2, minQuantity: 2 })]);
  });

  it('cancels an invoice, restores stock, logs CANCEL movements and refuses a second cancel', async () => {
    const product = await addProduct({ quantity: 10, unitPrice: 4 });
    const invoice: any = await service.create({ id: cashier.id }, { items: [{ productId: product.id, quantity: 3 }] } as any);
    expect((await productRepo.findOneBy({ id: product.id })).quantity).toBe(7);

    const cancelled: any = await service.cancel(invoice.id, { id: admin.id, name: 'Admin', role: 'ADMIN' });
    expect(cancelled.status).toBe('CANCELLED');
    expect(cancelled.cancelledBy).toBe(admin.id);
    expect((await productRepo.findOneBy({ id: product.id })).quantity).toBe(10);

    const cancels = await movementRepo.find({ where: { invoiceId: invoice.id, type: 'CANCEL' } });
    expect(cancels).toHaveLength(1);
    expect(cancels[0].quantity).toBe(3);

    await expect(service.cancel(invoice.id, { id: admin.id })).rejects.toBeInstanceOf(ConflictException);
    expect((await productRepo.findOneBy({ id: product.id })).quantity).toBe(10);
  });
});
