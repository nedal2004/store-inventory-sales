import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { roundMoney } from '../common/utils/money';
import { Invoice } from '../database/entities/invoice.entity';
import { Product } from '../database/entities/product.entity';

function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Invoice) private readonly invoiceRepo: Repository<Invoice>,
    @InjectRepository(Product) private readonly productRepo: Repository<Product>,
  ) {}

  async summary() {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const start7 = new Date(startOfToday);
    start7.setDate(start7.getDate() - 6);

    const todays = await this.invoiceRepo
      .createQueryBuilder('invoice')
      .select('COALESCE(SUM(invoice.total), 0)', 'sales')
      .addSelect('COUNT(invoice.id)', 'count')
      .where('invoice.status = :status', { status: 'COMPLETED' })
      .andWhere('invoice.createdAt >= :start', { start: startOfToday })
      .getRawOne();

    const month = await this.invoiceRepo
      .createQueryBuilder('invoice')
      .select('COALESCE(SUM(invoice.total), 0)', 'sales')
      .addSelect('COUNT(invoice.id)', 'count')
      .where('invoice.status = :status', { status: 'COMPLETED' })
      .andWhere('invoice.createdAt >= :start', { start: startOfMonth })
      .getRawOne();

    const recentInvoices = await this.invoiceRepo.find({
      relations: { customer: true, user: true },
      order: { createdAt: 'DESC', id: 'DESC' },
      take: 5,
    });

    const products = await this.productRepo
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category')
      .where('product.isActive = :active', { active: true })
      .getMany();

    const lowAll = products
      .filter((p) => p.quantity > 0 && p.quantity <= p.minQuantity)
      .sort((a, b) => a.quantity / Math.max(1, a.minQuantity) - b.quantity / Math.max(1, b.minQuantity));
    const outOfStock = products.filter((p) => p.quantity <= 0);

    const weekInvoices = await this.invoiceRepo
      .createQueryBuilder('invoice')
      .where('invoice.status = :status', { status: 'COMPLETED' })
      .andWhere('invoice.createdAt >= :start', { start: start7 })
      .getMany();

    const seriesMap = new Map<string, { date: string; sales: number; invoices: number }>();
    for (let i = 0; i < 7; i += 1) {
      const day = new Date(start7);
      day.setDate(day.getDate() + i);
      const key = toDateKey(day);
      seriesMap.set(key, { date: key, sales: 0, invoices: 0 });
    }
    for (const invoice of weekInvoices) {
      const entry = seriesMap.get(toDateKey(new Date(invoice.createdAt)));
      if (entry) {
        entry.sales = roundMoney(entry.sales + Number(invoice.total));
        entry.invoices += 1;
      }
    }

    return {
      today: { sales: roundMoney(Number(todays?.sales || 0)), invoiceCount: Number(todays?.count || 0) },
      month: { sales: roundMoney(Number(month?.sales || 0)), invoiceCount: Number(month?.count || 0) },
      lowStockCount: lowAll.length,
      outOfStockCount: outOfStock.length,
      totalProducts: products.length,
      lowStock: lowAll.slice(0, 8).map((p) => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        quantity: p.quantity,
        minQuantity: p.minQuantity,
        categoryName: p.category?.name || null,
      })),
      salesSeries: Array.from(seriesMap.values()),
      recentInvoices: recentInvoices.map((invoice) => ({
        id: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        total: invoice.total,
        status: invoice.status,
        createdAt: invoice.createdAt,
        customerName: invoice.customer?.name || 'Walk-in customer',
        cashierName: invoice.user?.name || '',
      })),
    };
  }
}
