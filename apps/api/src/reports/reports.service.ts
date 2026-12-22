import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ActivityService } from '../activity/activity.service';
import { roundMoney } from '../common/utils/money';
import { InvoiceItem } from '../database/entities/invoice-item.entity';
import { Product } from '../database/entities/product.entity';
import { PurchaseDraft } from '../database/entities/purchase-draft.entity';
import { PurchaseDraftItem } from '../database/entities/purchase-draft-item.entity';
import { ReorderGroup, ReorderSourceProduct, UNASSIGNED_SUPPLIER, buildReorderGroups } from './reorder';

function rawValue(row: any, key: string): any {
  if (row[key] !== undefined) return row[key];
  return row[key.toLowerCase()];
}

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Product) private readonly productRepo: Repository<Product>,
    @InjectRepository(InvoiceItem) private readonly itemRepo: Repository<InvoiceItem>,
    @InjectRepository(PurchaseDraft) private readonly draftRepo: Repository<PurchaseDraft>,
    @InjectRepository(PurchaseDraftItem) private readonly draftItemRepo: Repository<PurchaseDraftItem>,
    private readonly activity: ActivityService,
  ) {}

  async getStockReport() {
    const products = await this.productRepo.find({
      where: { isActive: true },
      relations: { category: true, supplier: true },
      order: { name: 'ASC' },
    });
    const lowStock = products.filter((p) => p.quantity > 0 && p.quantity <= p.minQuantity);
    const outOfStock = products.filter((p) => p.quantity <= 0);
    const stockValueCost = roundMoney(
      products.reduce((sum, p) => sum + p.quantity * (p.costPrice > 0 ? p.costPrice : p.unitPrice), 0),
    );
    const stockValueRetail = roundMoney(products.reduce((sum, p) => sum + p.quantity * p.unitPrice, 0));

    const rawBest = await this.itemRepo
      .createQueryBuilder('item')
      .innerJoin('item.invoice', 'invoice')
      .select('item.productId', 'productId')
      .addSelect('MAX(item.productName)', 'productName')
      .addSelect('SUM(item.quantity)', 'quantitySold')
      .addSelect('SUM(item.lineTotal)', 'revenue')
      .where('invoice.status = :status', { status: 'COMPLETED' })
      .groupBy('item.productId')
      .orderBy('SUM(item.quantity)', 'DESC')
      .limit(5)
      .getRawMany();

    const bestSellers = rawBest.map((row: any) => ({
      productId: Number(rawValue(row, 'productId')),
      productName: rawValue(row, 'productName'),
      quantitySold: Number(rawValue(row, 'quantitySold')),
      revenue: roundMoney(Number(rawValue(row, 'revenue'))),
    }));

    return {
      generatedAt: new Date().toISOString(),
      totalProducts: products.length,
      lowStockCount: lowStock.length,
      outOfStockCount: outOfStock.length,
      stockValueCost,
      stockValueRetail,
      lowStock,
      outOfStock,
      bestSellers,
    };
  }

  async createReorderDraft(userId: number) {
    const products = await this.productRepo.find({ where: { isActive: true }, relations: { supplier: true } });
    const source: ReorderSourceProduct[] = products.map((p) => ({
      id: p.id,
      name: p.name,
      sku: p.sku,
      quantity: p.quantity,
      minQuantity: p.minQuantity,
      supplierId: p.supplierId,
      supplierName: p.supplier?.name || null,
    }));
    const groups = buildReorderGroups(source);
    const draft = await this.draftRepo.save(this.draftRepo.create({ userId, note: 'Reorder draft for low-stock products' }));
    const items: PurchaseDraftItem[] = [];
    for (const group of groups) {
      for (const line of group.items) {
        const item = this.draftItemRepo.create({
          draftId: draft.id,
          productId: line.productId,
          productName: line.productName,
          sku: line.sku,
          supplierId: line.supplierId,
          supplierName: line.supplierName,
          currentQuantity: line.currentQuantity,
          minQuantity: line.minQuantity,
          suggestedQty: line.suggestedQty,
        });
        items.push(await this.draftItemRepo.save(item));
      }
    }
    await this.activity.log({ userId, action: 'REORDER_DRAFT_CREATED', entityType: 'purchase_draft', entityId: String(draft.id), description: `Reorder draft #${draft.id} saved with ${items.length} item(s)` });
    return this.decorate(draft, items);
  }

  async listReorderDrafts() {
    const drafts = await this.draftRepo.find({ order: { createdAt: 'DESC', id: 'DESC' }, take: 5 });
    const result = [];
    for (const draft of drafts) {
      const items = await this.draftItemRepo.find({ where: { draftId: draft.id }, order: { id: 'ASC' } });
      result.push(this.decorate(draft, items));
    }
    return result;
  }

  private decorate(draft: PurchaseDraft, items: PurchaseDraftItem[]) {
    const groupsMap = new Map<string, ReorderGroup>();
    for (const item of items) {
      const key = item.supplierId ? `id:${item.supplierId}` : 'unassigned';
      let group = groupsMap.get(key);
      if (!group) {
        group = { supplierId: item.supplierId ?? null, supplierName: item.supplierName || UNASSIGNED_SUPPLIER, items: [] };
        groupsMap.set(key, group);
      }
      group.items.push({
        productId: item.productId,
        productName: item.productName,
        sku: item.sku,
        supplierId: item.supplierId ?? null,
        supplierName: item.supplierName || UNASSIGNED_SUPPLIER,
        currentQuantity: item.currentQuantity,
        minQuantity: item.minQuantity,
        suggestedQty: item.suggestedQty,
      });
    }
    const groups = Array.from(groupsMap.values());
    const totalSuggested = items.reduce((sum, item) => sum + item.suggestedQty, 0);
    return {
      id: draft.id,
      userId: draft.userId,
      note: draft.note,
      createdAt: draft.createdAt,
      items,
      groups,
      totalItems: items.length,
      totalSuggested,
    };
  }
}
