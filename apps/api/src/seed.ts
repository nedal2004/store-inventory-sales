import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { AppModule } from './app.module';
import { Role } from './common/enums/role.enum';
import {
  Category,
  Customer,
  Invoice,
  InvoiceItem,
  Product,
  PurchaseDraft,
  PurchaseDraftItem,
  StockMovement,
  Supplier,
  User,
} from './database/entities';
import { Notification } from './database/schemas/notification.schema';
import { ActivityLog } from './database/schemas/activity-log.schema';
import { UserPreference } from './database/schemas/user-preference.schema';
import { ImportJob } from './database/schemas/import-job.schema';
import { InvoicesService } from './invoices/invoices.service';
import { NotificationsService } from './notifications/notifications.service';

const SEED_CATEGORIES = [
  { name: 'Chargers & Cables', description: 'Wall chargers, car chargers and data cables' },
  { name: 'Phone Cases', description: 'Protective cases and covers' },
  { name: 'Audio', description: 'Earphones, headphones and speakers' },
  { name: 'Power Banks', description: 'Portable batteries and chargers' },
  { name: 'Computer Accessories', description: 'Keyboards, mice, hubs and storage' },
];

const SEED_SUPPLIERS = [
  { name: 'TechLine Imports', contactName: 'Sami Hassan', phone: '+970 59 111 2233', email: 'sales@techline.example', address: 'Gaza', notes: 'Main charger supplier' },
  { name: 'Gaza Mobile Supply', contactName: 'Rami Younis', phone: '+970 59 222 3344', email: 'orders@gazamobile.example', address: 'Gaza', notes: 'Phone cases and accessories' },
  { name: 'Alpha Accessories', contactName: 'Dina Farah', phone: '+970 59 333 4455', email: 'hello@alphaacc.example', address: 'Khan Younis', notes: 'Mixed accessories' },
  { name: 'SoundHub Distribution', contactName: 'Tareq Salem', phone: '+970 59 444 5566', email: 'sales@soundhub.example', address: 'Gaza', notes: 'Audio products' },
  { name: 'PowerCell Trading', contactName: 'Hani Matar', phone: '+970 59 555 6677', email: 'orders@powercell.example', address: 'Deir al-Balah', notes: 'Power banks' },
  { name: 'DeskPro Wholesale', contactName: 'Lubna Nasser', phone: '+970 59 666 7788', email: 'sales@deskpro.example', address: 'Gaza', notes: 'Computer accessories' },
];

interface SeedProduct {
  sku: string;
  name: string;
  category: string;
  supplier: string;
  unitPrice: number;
  costPrice: number;
  quantity: number;
  minQuantity: number;
  description?: string;
}

const SEED_PRODUCTS: SeedProduct[] = [
  { sku: 'CH-USB-C20', name: 'Fast USB-C Charger 20W', category: 'Chargers & Cables', supplier: 'TechLine Imports', unitPrice: 12.5, costPrice: 7.5, quantity: 40, minQuantity: 10 },
  { sku: 'CH-USB-C65', name: '65W GaN Charger', category: 'Chargers & Cables', supplier: 'TechLine Imports', unitPrice: 28, costPrice: 18, quantity: 14, minQuantity: 5 },
  { sku: 'CB-USB-C-L', name: 'USB-C to Lightning Cable 1m', category: 'Chargers & Cables', supplier: 'TechLine Imports', unitPrice: 8.5, costPrice: 4.5, quantity: 60, minQuantity: 15 },
  { sku: 'CB-USB-C-C', name: 'USB-C to USB-C Cable 2m', category: 'Chargers & Cables', supplier: 'Gaza Mobile Supply', unitPrice: 9.5, costPrice: 5, quantity: 0, minQuantity: 10 },
  { sku: 'CB-MICRO', name: 'Micro-USB Cable 1m', category: 'Chargers & Cables', supplier: 'Gaza Mobile Supply', unitPrice: 3.5, costPrice: 1.6, quantity: 90, minQuantity: 20 },
  { sku: 'CH-CAR', name: 'Dual Car Charger 24W', category: 'Chargers & Cables', supplier: 'TechLine Imports', unitPrice: 11, costPrice: 6, quantity: 25, minQuantity: 8 },
  { sku: 'CS-IP15CLR', name: 'Clear Case iPhone 15', category: 'Phone Cases', supplier: 'Gaza Mobile Supply', unitPrice: 7, costPrice: 3, quantity: 35, minQuantity: 10 },
  { sku: 'CS-SAM-A55', name: 'Silicone Case Galaxy A55', category: 'Phone Cases', supplier: 'Gaza Mobile Supply', unitPrice: 6.5, costPrice: 2.8, quantity: 6, minQuantity: 10 },
  { sku: 'CS-UNI-UNI', name: 'Universal Flip Case 6.5"', category: 'Phone Cases', supplier: 'Alpha Accessories', unitPrice: 8, costPrice: 3.5, quantity: 20, minQuantity: 6 },
  { sku: 'CS-PRIV', name: 'Privacy Screen Case 6.1"', category: 'Phone Cases', supplier: 'Alpha Accessories', unitPrice: 14, costPrice: 8, quantity: 12, minQuantity: 4 },
  { sku: 'CS-IP15BLK', name: 'Black Rugged Case iPhone 15', category: 'Phone Cases', supplier: 'Gaza Mobile Supply', unitPrice: 11, costPrice: 5.5, quantity: 18, minQuantity: 6 },
  { sku: 'AU-EAR-BUDS', name: 'Wired Earphones Bass', category: 'Audio', supplier: 'SoundHub Distribution', unitPrice: 6, costPrice: 2.5, quantity: 55, minQuantity: 15 },
  { sku: 'AU-BT-EARBT', name: 'Bluetooth Earbuds Pro', category: 'Audio', supplier: 'SoundHub Distribution', unitPrice: 32, costPrice: 19, quantity: 9, minQuantity: 6 },
  { sku: 'AU-SPK-MINI', name: 'Mini Bluetooth Speaker', category: 'Audio', supplier: 'SoundHub Distribution', unitPrice: 22, costPrice: 12.5, quantity: 4, minQuantity: 6 },
  { sku: 'AU-HEAD-ST', name: 'Studio Headphones', category: 'Audio', supplier: 'SoundHub Distribution', unitPrice: 45, costPrice: 28, quantity: 7, minQuantity: 3 },
  { sku: 'AU-AUX-1M', name: 'Aux Cable 1m', category: 'Audio', supplier: 'SoundHub Distribution', unitPrice: 4, costPrice: 1.5, quantity: 70, minQuantity: 20 },
  { sku: 'PB-10000', name: 'Power Bank 10000mAh', category: 'Power Banks', supplier: 'PowerCell Trading', unitPrice: 19, costPrice: 11, quantity: 22, minQuantity: 8 },
  { sku: 'PB-20000', name: 'Power Bank 20000mAh PD', category: 'Power Banks', supplier: 'PowerCell Trading', unitPrice: 34, costPrice: 21, quantity: 15, minQuantity: 5 },
  { sku: 'PB-5000', name: 'Mini Power Bank 5000mAh', category: 'Power Banks', supplier: 'PowerCell Trading', unitPrice: 12, costPrice: 6.5, quantity: 0, minQuantity: 6 },
  { sku: 'PB-SOLAR', name: 'Solar Power Bank 15000mAh', category: 'Power Banks', supplier: 'PowerCell Trading', unitPrice: 29, costPrice: 17, quantity: 10, minQuantity: 4 },
  { sku: 'PB-CABLE', name: 'Built-in Cable Power Bank 8000mAh', category: 'Power Banks', supplier: 'PowerCell Trading', unitPrice: 17, costPrice: 9.5, quantity: 5, minQuantity: 8 },
  { sku: 'KB-MECH-W', name: 'Wireless Keyboard', category: 'Computer Accessories', supplier: 'DeskPro Wholesale', unitPrice: 38, costPrice: 24, quantity: 11, minQuantity: 4 },
  { sku: 'MS-WL-SIL', name: 'Wireless Silent Mouse', category: 'Computer Accessories', supplier: 'DeskPro Wholesale', unitPrice: 14, costPrice: 7, quantity: 30, minQuantity: 8 },
  { sku: 'MS-GAM-RGB', name: 'RGB Gaming Mouse', category: 'Computer Accessories', supplier: 'DeskPro Wholesale', unitPrice: 26, costPrice: 15, quantity: 9, minQuantity: 4 },
  { sku: 'HD-USB-HUB', name: 'USB-C Hub 5-in-1', category: 'Computer Accessories', supplier: 'DeskPro Wholesale', unitPrice: 27, costPrice: 16, quantity: 13, minQuantity: 5 },
  { sku: 'ST-USB-64', name: 'USB Flash Drive 64GB', category: 'Computer Accessories', supplier: 'Alpha Accessories', unitPrice: 8.5, costPrice: 4.2, quantity: 45, minQuantity: 12 },
  { sku: 'ST-SSD-500', name: 'Portable SSD 500GB', category: 'Computer Accessories', supplier: 'DeskPro Wholesale', unitPrice: 58, costPrice: 40, quantity: 6, minQuantity: 4 },
  { sku: 'WB-LAPTOP', name: 'Aluminium Laptop Stand', category: 'Computer Accessories', supplier: 'DeskPro Wholesale', unitPrice: 21, costPrice: 11, quantity: 16, minQuantity: 5 },
  { sku: 'CL-SCREEN', name: 'Screen Cleaning Kit', category: 'Computer Accessories', supplier: 'Alpha Accessories', unitPrice: 5, costPrice: 1.8, quantity: 80, minQuantity: 20 },
  { sku: 'HP-PADS', name: 'Laptop Cooling Pad', category: 'Computer Accessories', supplier: 'DeskPro Wholesale', unitPrice: 24, costPrice: 13.5, quantity: 3, minQuantity: 5 },
];

const SEED_CUSTOMERS = [
  { name: 'Ahmad Mansour', phone: '0599111001', email: 'ahmad.mansour@example.com', address: 'Rimal, Gaza' },
  { name: 'Fatima Saleh', phone: '0599111002', email: 'fatima.saleh@example.com', address: 'Nasr, Gaza' },
  { name: 'Mohammed Odeh', phone: '0599111003', email: 'mohammed.odeh@example.com', address: 'Shejaiya, Gaza' },
  { name: 'Layla Hassan', phone: '0599111004', email: 'layla.hassan@example.com', address: 'Tal al-Hawa, Gaza' },
  { name: 'Yousef Barakat', phone: '0599111005', email: 'yousef.barakat@example.com', address: 'Nuseirat' },
  { name: 'Huda Qasem', phone: '0599111006', email: 'huda.qasem@example.com', address: 'Rimal, Gaza' },
  { name: 'Omar Abu Saada', phone: '0599111007', email: 'omar.abusaada@example.com', address: 'Zaitoun, Gaza' },
  { name: 'Nisreen Khalil', phone: '0599111008', email: 'nisreen.khalil@example.com', address: 'Khan Younis' },
  { name: 'Khaled Zaqout', phone: '0599111009', email: 'khaled.zaqout@example.com', address: 'Jabalia' },
  { name: 'Rania Shurrab', phone: '0599111010', email: 'rania.shurrab@example.com', address: 'Deir al-Balah' },
];

interface InvoiceSpec {
  daysAgo: number;
  hoursAgo: number;
  customer: number;
  items: { sku: string; quantity: number }[];
  discountPercent: number;
  taxRate: number;
  paymentMethod: string;
  cancel?: boolean;
}

const INVOICE_SPECS: InvoiceSpec[] = [
  { daysAgo: 6, hoursAgo: 5, customer: 0, items: [{ sku: 'CH-USB-C20', quantity: 2 }, { sku: 'CB-USB-C-L', quantity: 1 }], discountPercent: 0, taxRate: 0, paymentMethod: 'CASH' },
  { daysAgo: 6, hoursAgo: 2, customer: 1, items: [{ sku: 'CS-IP15CLR', quantity: 1 }, { sku: 'AU-EAR-BUDS', quantity: 2 }], discountPercent: 5, taxRate: 0, paymentMethod: 'CARD' },
  { daysAgo: 5, hoursAgo: 4, customer: 2, items: [{ sku: 'PB-10000', quantity: 1 }, { sku: 'CB-MICRO', quantity: 2 }], discountPercent: 0, taxRate: 0, paymentMethod: 'CASH' },
  { daysAgo: 4, hoursAgo: 6, customer: 3, items: [{ sku: 'AU-HEAD-ST', quantity: 1 }, { sku: 'AU-EAR-BUDS', quantity: 1 }], discountPercent: 0, taxRate: 5, paymentMethod: 'CARD' },
  { daysAgo: 4, hoursAgo: 1, customer: 4, items: [{ sku: 'ST-USB-64', quantity: 1 }, { sku: 'MS-WL-SIL', quantity: 1 }], discountPercent: 10, taxRate: 0, paymentMethod: 'CASH' },
  { daysAgo: 3, hoursAgo: 7, customer: 5, items: [{ sku: 'CH-USB-C65', quantity: 1 }, { sku: 'CB-USB-C-L', quantity: 2 }], discountPercent: 0, taxRate: 0, paymentMethod: 'TRANSFER' },
  { daysAgo: 3, hoursAgo: 3, customer: 6, items: [{ sku: 'CL-SCREEN', quantity: 3 }, { sku: 'CB-MICRO', quantity: 1 }], discountPercent: 0, taxRate: 0, paymentMethod: 'CASH' },
  { daysAgo: 2, hoursAgo: 8, customer: 7, items: [{ sku: 'KB-MECH-W', quantity: 1 }, { sku: 'MS-WL-SIL', quantity: 1 }], discountPercent: 5, taxRate: 5, paymentMethod: 'CARD' },
  { daysAgo: 2, hoursAgo: 5, customer: 8, items: [{ sku: 'PB-20000', quantity: 1 }, { sku: 'CB-USB-C-L', quantity: 1 }], discountPercent: 0, taxRate: 0, paymentMethod: 'CASH' },
  { daysAgo: 2, hoursAgo: 2, customer: 9, items: [{ sku: 'CS-IP15CLR', quantity: 2 }, { sku: 'CS-PRIV', quantity: 1 }], discountPercent: 0, taxRate: 0, paymentMethod: 'CARD' },
  { daysAgo: 1, hoursAgo: 6, customer: 0, items: [{ sku: 'HD-USB-HUB', quantity: 1 }, { sku: 'ST-USB-64', quantity: 2 }], discountPercent: 0, taxRate: 5, paymentMethod: 'TRANSFER' },
  { daysAgo: 1, hoursAgo: 3, customer: 2, items: [{ sku: 'AU-BT-EARBT', quantity: 1 }], discountPercent: 0, taxRate: 0, paymentMethod: 'CASH' },
  { daysAgo: 0, hoursAgo: 5, customer: 3, items: [{ sku: 'PB-10000', quantity: 2 }, { sku: 'CB-USB-C-L', quantity: 1 }], discountPercent: 5, taxRate: 0, paymentMethod: 'CARD' },
  { daysAgo: 0, hoursAgo: 2, customer: 5, items: [{ sku: 'MS-GAM-RGB', quantity: 1 }, { sku: 'AU-EAR-BUDS', quantity: 1 }], discountPercent: 0, taxRate: 0, paymentMethod: 'CASH' },
  { daysAgo: 2, hoursAgo: 1, customer: 4, items: [{ sku: 'CS-UNI-UNI', quantity: 1 }, { sku: 'CL-SCREEN', quantity: 2 }], discountPercent: 0, taxRate: 0, paymentMethod: 'CASH', cancel: true },
];

async function runSeed(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  const ds = app.get(DataSource);

  const clearOrder = [PurchaseDraftItem, PurchaseDraft, StockMovement, InvoiceItem, Invoice, Product, Customer, Supplier, Category, User];
  for (const entity of clearOrder) {
    await ds.createQueryBuilder().delete().from(entity).execute();
  }
  for (const modelName of [Notification.name, ActivityLog.name, UserPreference.name, ImportJob.name]) {
    const model = app.get<Model<any>>(getModelToken(modelName));
    await model.deleteMany({}).exec();
  }

  const password = process.env.SEED_PASSWORD || 'Demo@1234';
  const passwordHash = await bcrypt.hash(password, 10);
  const userRepo = ds.getRepository(User);
  const admin = await userRepo.save(userRepo.create({ name: 'Admin User', email: 'admin@demo.local', passwordHash, role: Role.ADMIN, isActive: true }));
  const cashier = await userRepo.save(userRepo.create({ name: 'Cashier User', email: 'cashier@demo.local', passwordHash, role: Role.CASHIER, isActive: true }));
  await userRepo.save(userRepo.create({ name: 'Accountant User', email: 'accountant@demo.local', passwordHash, role: Role.ACCOUNTANT, isActive: true }));

  const categoryRepo = ds.getRepository(Category);
  const supplierRepo = ds.getRepository(Supplier);
  const productRepo = ds.getRepository(Product);
  const customerRepo = ds.getRepository(Customer);

  const categoryMap = new Map<string, Category>();
  for (const category of SEED_CATEGORIES) {
    const saved = await categoryRepo.save(categoryRepo.create(category));
    categoryMap.set(saved.name, saved);
  }
  const supplierMap = new Map<string, Supplier>();
  for (const supplier of SEED_SUPPLIERS) {
    const saved = await supplierRepo.save(supplierRepo.create(supplier));
    supplierMap.set(saved.name, saved);
  }

  const productMap = new Map<string, Product>();
  for (const product of SEED_PRODUCTS) {
    const saved = await productRepo.save(
      productRepo.create({
        sku: product.sku,
        name: product.name,
        description: product.description ?? null,
        categoryId: categoryMap.get(product.category)?.id ?? null,
        supplierId: supplierMap.get(product.supplier)?.id ?? null,
        unitPrice: product.unitPrice,
        costPrice: product.costPrice,
        quantity: product.quantity,
        minQuantity: product.minQuantity,
        isActive: true,
      }),
    );
    productMap.set(saved.sku, saved);
  }

  const customers: Customer[] = [];
  for (const customer of SEED_CUSTOMERS) {
    customers.push(await customerRepo.save(customerRepo.create({ ...customer, notes: null })));
  }

  const invoicesService = app.get(InvoicesService);
  const now = new Date();
  let invoiceCount = 0;
  let cancelledInvoiceId: number | null = null;
  for (let i = 0; i < INVOICE_SPECS.length; i += 1) {
    const spec = INVOICE_SPECS[i];
    const at = new Date(now.getTime() - spec.daysAgo * 86400000 - spec.hoursAgo * 3600000);
    const actor = i % 2 === 0 ? cashier : admin;
    const created = await invoicesService.create(
      actor,
      {
        customerId: customers[spec.customer].id,
        items: spec.items.map((item) => ({ productId: productMap.get(item.sku).id, quantity: item.quantity })),
        discountPercent: spec.discountPercent,
        taxRate: spec.taxRate,
        paymentMethod: spec.paymentMethod,
      },
      { at },
    );
    invoiceCount += 1;
    if (spec.cancel) cancelledInvoiceId = created.id;
  }
  if (cancelledInvoiceId) {
    await invoicesService.cancel(cancelledInvoiceId, admin);
  }

  const notifications = app.get(NotificationsService);
  const allProducts = await productRepo.find();
  const lowOrOut = allProducts
    .filter((p) => p.minQuantity > 0 && p.quantity <= p.minQuantity)
    .slice(0, 10)
    .map((p) => ({ id: p.id, name: p.name, quantity: p.quantity, minQuantity: p.minQuantity }));
  await notifications.notifyLowStock(lowOrOut);
  await notifications.create(admin.id, {
    type: 'SYSTEM',
    title: 'Demo data ready',
    message: `Seeded ${SEED_PRODUCTS.length} products, ${SEED_CUSTOMERS.length} customers and ${invoiceCount} invoices.`,
    link: '/dashboard',
  });

  console.log('\nSeed complete.');
  console.log(`Products: ${SEED_PRODUCTS.length} | Customers: ${SEED_CUSTOMERS.length} | Invoices: ${invoiceCount}`);
  console.log('Demo accounts (demo-only password; override with SEED_PASSWORD):');
  console.log(`  admin@demo.local / ${password} (Admin)`);
  console.log(`  cashier@demo.local / ${password} (Cashier)`);
  console.log(`  accountant@demo.local / ${password} (Accountant)\n`);
  await app.close();
}

runSeed().catch((error) => {
  console.error('Seed failed:', error);
  process.exit(1);
});
