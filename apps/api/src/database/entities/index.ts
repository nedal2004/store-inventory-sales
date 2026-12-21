import { Category } from './category.entity';
import { Customer } from './customer.entity';
import { Invoice } from './invoice.entity';
import { InvoiceItem } from './invoice-item.entity';
import { Product } from './product.entity';
import { PurchaseDraft } from './purchase-draft.entity';
import { PurchaseDraftItem } from './purchase-draft-item.entity';
import { StockMovement } from './stock-movement.entity';
import { Supplier } from './supplier.entity';
import { User } from './user.entity';

export {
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
};

export const ENTITIES = [
  User,
  Category,
  Supplier,
  Product,
  Customer,
  Invoice,
  InvoiceItem,
  StockMovement,
  PurchaseDraft,
  PurchaseDraftItem,
];
