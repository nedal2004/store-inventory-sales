export type Role = 'ADMIN' | 'CASHIER' | 'ACCOUNTANT';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  createdAt?: string;
}

export interface Preferences {
  theme: 'light' | 'dark';
  pageSize: 10 | 20 | 50;
  displayCurrency: 'base' | 'second';
}

export interface ExchangeRate {
  base: string;
  quote: string;
  rate: number;
  fetchedAt: string;
  stale: boolean;
  source: string;
}

export interface Category {
  id: number;
  name: string;
  description?: string | null;
  createdAt?: string;
}

export interface Supplier {
  id: number;
  name: string;
  contactName?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  notes?: string | null;
}

export interface Product {
  id: number;
  sku: string;
  name: string;
  description?: string | null;
  categoryId?: number | null;
  supplierId?: number | null;
  category?: Category | null;
  supplier?: Supplier | null;
  unitPrice: number;
  costPrice: number;
  quantity: number;
  minQuantity: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  recentMovements?: StockMovement[];
}

export interface Customer {
  id: number;
  name: string;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  notes?: string | null;
  createdAt?: string;
  invoices?: Invoice[];
}

export interface InvoiceItem {
  id: number;
  invoiceId?: number;
  productId: number;
  productName: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Invoice {
  id: number;
  invoiceNumber: string;
  customerId?: number | null;
  customer?: Customer | null;
  userId: number;
  user?: User | null;
  status: 'COMPLETED' | 'CANCELLED';
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  currency: string;
  secondCurrency: string;
  exchangeRate?: number | null;
  exchangeRateFetchedAt?: string | null;
  exchangeRateStale?: boolean;
  paymentMethod?: string;
  notes?: string | null;
  createdAt: string;
  cancelledAt?: string | null;
  items?: InvoiceItem[];
}

export interface StockMovement {
  id: number;
  productId: number;
  invoiceId?: number | null;
  type: string;
  quantity: number;
  note?: string | null;
  createdAt: string;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface NotificationItem {
  id: string;
  userId: number;
  type: string;
  title: string;
  message: string;
  productId?: number | null;
  link?: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationsResponse {
  items: NotificationItem[];
  unreadCount: number;
}

export interface ActivityEntry {
  id: string;
  userId?: number | null;
  userName: string;
  role?: string | null;
  action: string;
  entityType?: string | null;
  entityId?: string | null;
  description: string;
  createdAt: string;
}

export interface DashboardSummary {
  today: { sales: number; invoiceCount: number };
  month: { sales: number; invoiceCount: number };
  lowStockCount: number;
  outOfStockCount: number;
  totalProducts: number;
  lowStock: { id: number; name: string; sku: string; quantity: number; minQuantity: number; categoryName?: string | null }[];
  salesSeries: { date: string; sales: number; invoices: number }[];
  recentInvoices: { id: number; invoiceNumber: string; total: number; status: string; createdAt: string; customerName: string; cashierName: string }[];
}

export interface BestSeller {
  productId: number;
  productName: string;
  quantitySold: number;
  revenue: number;
}

export interface StockReport {
  generatedAt: string;
  totalProducts: number;
  lowStockCount: number;
  outOfStockCount: number;
  stockValueCost: number;
  stockValueRetail: number;
  lowStock: Product[];
  outOfStock: Product[];
  bestSellers: BestSeller[];
}

export interface ReorderItem {
  id?: number;
  productId: number;
  productName: string;
  sku: string;
  supplierId?: number | null;
  supplierName?: string | null;
  currentQuantity: number;
  minQuantity: number;
  suggestedQty: number;
}

export interface ReorderGroup {
  supplierId?: number | null;
  supplierName: string;
  items: ReorderItem[];
}

export interface ReorderDraft {
  id: number;
  userId?: number;
  note?: string | null;
  createdAt: string;
  items: ReorderItem[];
  groups?: ReorderGroup[];
  totalItems?: number;
  totalSuggested?: number;
}

export interface ImportPreviewRow {
  rowNumber: number;
  sku: string;
  name: string;
  description?: string | null;
  categoryName?: string | null;
  supplierName?: string | null;
  unitPrice?: number | null;
  costPrice?: number | null;
  quantity?: number | null;
  minQuantity?: number | null;
  valid: boolean;
  isDuplicate: boolean;
  duplicateInFile: boolean;
  errors: string[];
  action: 'create' | 'update' | 'skip' | 'error';
}

export interface ImportPreview {
  rows: ImportPreviewRow[];
  summary: { total: number; valid: number; duplicates: number; errors: number; newProducts: number };
}

export interface ImportResult {
  totalRows: number;
  created: number;
  updated: number;
  skipped: number;
  errors: { rowNumber: number; sku?: string; message: string }[];
  duplicateStrategy: string;
  jobId?: string;
}
