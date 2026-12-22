import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, DataSource, In, Repository } from 'typeorm';
import { ActivityService } from '../activity/activity.service';
import { isDateOnly, normalizePage, normalizePageSize, paginate } from '../common/utils/pagination';
import { Customer } from '../database/entities/customer.entity';
import { Invoice } from '../database/entities/invoice.entity';
import { InvoiceItem } from '../database/entities/invoice-item.entity';
import { Product } from '../database/entities/product.entity';
import { StockMovement } from '../database/entities/stock-movement.entity';
import { ExchangeRateInfo, ExchangeRateService } from '../integrations/exchange-rate.service';
import { MailService } from '../mail/mail.service';
import { LowStockProduct, NotificationsService } from '../notifications/notifications.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { QueryInvoicesDto } from './dto/query-invoices.dto';
import { SendInvoiceEmailDto } from './dto/send-invoice-email.dto';
import { calculateInvoice } from './invoice-calculation';

export interface Actor {
  id: number;
  name?: string;
  role?: string;
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

@Injectable()
export class InvoicesService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Invoice) private readonly invoiceRepo: Repository<Invoice>,
    @InjectRepository(InvoiceItem) private readonly itemRepo: Repository<InvoiceItem>,
    @InjectRepository(Product) private readonly productRepo: Repository<Product>,
    @InjectRepository(StockMovement) private readonly movementRepo: Repository<StockMovement>,
    @InjectRepository(Customer) private readonly customerRepo: Repository<Customer>,
    private readonly exchangeRateService: ExchangeRateService,
    private readonly notificationsService: NotificationsService,
    private readonly activityService: ActivityService,
    private readonly mailService: MailService,
  ) {}

  /**
   * Creates a sale in ONE database transaction:
   * stock check -> totals -> invoice -> items -> stock decrement -> stock movements.
   * Any failure (for example insufficient stock) rolls the whole thing back.
   */
  async create(user: Actor, dto: CreateInvoiceDto, options?: { at?: Date }) {
    const at = options?.at ? new Date(options.at) : new Date();
    let rate: ExchangeRateInfo | null = null;
    try {
      rate = await this.exchangeRateService.getRate();
    } catch {
      rate = null;
    }

    const created = await this.dataSource.transaction(async (manager) => {
      const productsRepo = manager.getRepository(Product);
      const invoicesRepo = manager.getRepository(Invoice);
      const itemsRepo = manager.getRepository(InvoiceItem);
      const movementsRepo = manager.getRepository(StockMovement);

      if (dto.customerId !== undefined && dto.customerId !== null) {
        const customer = await manager.getRepository(Customer).findOneBy({ id: dto.customerId });
        if (!customer) throw new NotFoundException('Customer not found');
      }

      const requested = new Map<number, number>();
      for (const item of dto.items) {
        requested.set(item.productId, (requested.get(item.productId) || 0) + item.quantity);
      }
      const productIds = Array.from(requested.keys());
      const products = await productsRepo.findBy({ id: In(productIds) });
      const productMap = new Map(products.map((p) => [p.id, p]));

      const lines: { product: Product; quantity: number; unitPrice: number }[] = [];
      for (const [productId, quantity] of requested.entries()) {
        const product = productMap.get(productId);
        if (!product) throw new NotFoundException(`Product ${productId} not found`);
        if (!product.isActive) {
          throw new BadRequestException(`Product "${product.name}" is inactive and cannot be sold`);
        }
        if (quantity > product.quantity) {
          throw new ConflictException({
            statusCode: 409,
            message: `Insufficient stock for "${product.name}": requested ${quantity}, available ${product.quantity}`,
            fields: { [`items.${productId}`]: `Only ${product.quantity} in stock` },
          });
        }
        lines.push({ product, quantity, unitPrice: Number(product.unitPrice) });
      }

      const totals = calculateInvoice(
        lines.map((line) => ({ productId: line.product.id, quantity: line.quantity, unitPrice: line.unitPrice })),
        dto.discountPercent ?? 0,
        dto.taxRate ?? 0,
      );

      const dayStart = new Date(at);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(at);
      dayEnd.setHours(23, 59, 59, 999);
      const countToday = await invoicesRepo.count({ where: { createdAt: Between(dayStart, dayEnd) } });
      const ymd = `${at.getFullYear()}${String(at.getMonth() + 1).padStart(2, '0')}${String(at.getDate()).padStart(2, '0')}`;
      let sequence = countToday + 1;
      let invoiceNumber = `INV-${ymd}-${String(sequence).padStart(4, '0')}`;
      while ((await invoicesRepo.count({ where: { invoiceNumber } })) > 0) {
        sequence += 1;
        invoiceNumber = `INV-${ymd}-${String(sequence).padStart(4, '0')}`;
      }

      const invoice = invoicesRepo.create({
        invoiceNumber,
        customerId: dto.customerId ?? null,
        userId: user.id,
        status: 'COMPLETED',
        subtotal: totals.subtotal,
        discountPercent: totals.discountPercent,
        discountAmount: totals.discountAmount,
        taxRate: totals.taxRate,
        taxAmount: totals.taxAmount,
        total: totals.total,
        currency: 'USD',
        secondCurrency: rate?.quote || 'ILS',
        exchangeRate: rate ? rate.rate : null,
        exchangeRateFetchedAt: rate ? new Date(rate.fetchedAt) : null,
        exchangeRateStale: rate ? rate.stale : false,
        paymentMethod: dto.paymentMethod || 'CASH',
        notes: dto.notes?.trim() || null,
        createdAt: at,
      });
      const savedInvoice = await invoicesRepo.save(invoice);

      const lowStockProducts: LowStockProduct[] = [];
      for (let i = 0; i < lines.length; i += 1) {
        const line = lines[i];
        const lineTotal = totals.lines[i].lineTotal;
        await itemsRepo.save(
          itemsRepo.create({
            invoiceId: savedInvoice.id,
            productId: line.product.id,
            productName: line.product.name,
            unitPrice: line.unitPrice,
            quantity: line.quantity,
            lineTotal,
          }),
        );
        const product = productMap.get(line.product.id);
        product.quantity = product.quantity - line.quantity;
        await productsRepo.save(product);
        await movementsRepo.save(
          movementsRepo.create({
            productId: product.id,
            invoiceId: savedInvoice.id,
            userId: user.id,
            type: 'SALE',
            quantity: -line.quantity,
            note: `Sale ${savedInvoice.invoiceNumber}`,
          }),
        );
        if (product.quantity <= product.minQuantity) {
          lowStockProducts.push({ id: product.id, name: product.name, quantity: product.quantity, minQuantity: product.minQuantity });
        }
      }

      return {
        invoiceId: savedInvoice.id,
        invoiceNumber: savedInvoice.invoiceNumber,
        total: savedInvoice.total,
        lowStockProducts,
      };
    });

    if (created.lowStockProducts.length > 0) {
      await this.notificationsService.notifyLowStock(created.lowStockProducts);
    }
    await this.activityService.log({
      userId: user.id,
      userName: user.name,
      role: user.role,
      action: 'INVOICE_CREATED',
      entityType: 'invoice',
      entityId: String(created.invoiceId),
      description: `Invoice ${created.invoiceNumber} created for $${Number(created.total).toFixed(2)}`,
    });
    return this.getById(created.invoiceId);
  }

  async list(query: QueryInvoicesDto) {
    const page = normalizePage(query.page);
    const pageSize = normalizePageSize(query.pageSize, 10);
    const qb = this.invoiceRepo
      .createQueryBuilder('invoice')
      .leftJoinAndSelect('invoice.customer', 'customer')
      .leftJoinAndSelect('invoice.user', 'user');

    if (query.status) qb.andWhere('invoice.status = :status', { status: query.status });
    if (query.search && query.search.trim()) {
      const s = `%${query.search.trim().toLowerCase()}%`;
      qb.andWhere('(LOWER(invoice.invoiceNumber) LIKE :s OR LOWER(COALESCE(customer.name, \'\')) LIKE :s)', { s });
    }
    if (query.from) qb.andWhere('invoice.createdAt >= :from', { from: new Date(query.from) });
    if (query.to) {
      qb.andWhere('invoice.createdAt <= :to', { to: new Date(isDateOnly(query.to) ? `${query.to}T23:59:59.999` : query.to) });
    }
    qb.orderBy('invoice.createdAt', 'DESC').addOrderBy('invoice.id', 'DESC');

    const totalItems = await qb.getCount();
    const items = await qb
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getMany();
    return paginate(items, page, pageSize, totalItems);
  }

  async getById(id: number) {
    const invoice = await this.invoiceRepo.findOne({
      where: { id },
      relations: { customer: true, user: true },
    });
    if (!invoice) throw new NotFoundException('Invoice not found');
    const items = await this.itemRepo.find({ where: { invoiceId: id }, order: { id: 'ASC' } });
    return { ...invoice, items };
  }

  async cancel(id: number, user: Actor) {
    const result = await this.dataSource.transaction(async (manager) => {
      const invoicesRepo = manager.getRepository(Invoice);
      const itemsRepo = manager.getRepository(InvoiceItem);
      const productsRepo = manager.getRepository(Product);
      const movementsRepo = manager.getRepository(StockMovement);

      const invoice = await invoicesRepo.findOneBy({ id });
      if (!invoice) throw new NotFoundException('Invoice not found');
      if (invoice.status === 'CANCELLED') throw new ConflictException('Invoice is already cancelled');

      invoice.status = 'CANCELLED';
      invoice.cancelledAt = new Date();
      invoice.cancelledBy = user.id;
      await invoicesRepo.save(invoice);

      const items = await itemsRepo.findBy({ invoiceId: id });
      for (const item of items) {
        const product = await productsRepo.findOneBy({ id: item.productId });
        if (product) {
          product.quantity = product.quantity + item.quantity;
          await productsRepo.save(product);
        }
        await movementsRepo.save(
          movementsRepo.create({
            productId: item.productId,
            invoiceId: id,
            userId: user.id,
            type: 'CANCEL',
            quantity: item.quantity,
            note: `Cancel ${invoice.invoiceNumber}`,
          }),
        );
      }
      return { invoiceNumber: invoice.invoiceNumber };
    });

    await this.activityService.log({
      userId: user.id,
      userName: user.name,
      role: user.role,
      action: 'INVOICE_CANCELLED',
      entityType: 'invoice',
      entityId: String(id),
      description: `Invoice ${result.invoiceNumber} cancelled and stock restored`,
    });
    return this.getById(id);
  }

  async sendEmail(id: number, user: Actor, dto: SendInvoiceEmailDto) {
    const invoice: any = await this.getById(id);
    const to = (dto?.to || invoice.customer?.email || '').trim();
    if (!to) {
      throw new BadRequestException('Customer has no email address. Enter an email address to send the invoice to.');
    }

    const subject = `Invoice ${invoice.invoiceNumber} from Store Inventory & Sales`;
    const rowsHtml = invoice.items
      .map(
        (item: InvoiceItem) =>
          `<tr><td>${escapeHtml(item.productName)}</td><td align="right">${item.quantity}</td><td align="right">$${Number(item.unitPrice).toFixed(2)}</td><td align="right">$${Number(item.lineTotal).toFixed(2)}</td></tr>`,
      )
      .join('');
    const html = `<div style="font-family:Arial,sans-serif;max-width:640px;margin:auto;color:#1c2434">
  <h2 style="margin-bottom:4px">Store Inventory &amp; Sales</h2>
  <p style="margin-top:0">Invoice <strong>${escapeHtml(invoice.invoiceNumber)}</strong> · ${escapeHtml(new Date(invoice.createdAt).toLocaleString())}</p>
  <p>Customer: ${escapeHtml(invoice.customer?.name || 'Walk-in customer')}</p>
  <table style="width:100%;border-collapse:collapse" border="1" cellpadding="6">
    <thead><tr><th align="left">Product</th><th align="right">Qty</th><th align="right">Unit price</th><th align="right">Line total</th></tr></thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <p style="text-align:right;line-height:1.6;margin-top:12px">
    Subtotal: $${Number(invoice.subtotal).toFixed(2)}<br/>
    Discount (${invoice.discountPercent}%): -$${Number(invoice.discountAmount).toFixed(2)}<br/>
    Tax (${invoice.taxRate}%): $${Number(invoice.taxAmount).toFixed(2)}<br/>
    <strong>Total: $${Number(invoice.total).toFixed(2)}</strong>
  </p>
  <p>Status: ${escapeHtml(invoice.status)}</p>
</div>`;
    const textLines = [
      `Invoice ${invoice.invoiceNumber}`,
      `Date: ${new Date(invoice.createdAt).toISOString()}`,
      `Customer: ${invoice.customer?.name || 'Walk-in customer'}`,
      '',
      ...invoice.items.map(
        (item: InvoiceItem) =>
          `${item.productName} x${item.quantity} @ $${Number(item.unitPrice).toFixed(2)} = $${Number(item.lineTotal).toFixed(2)}`,
      ),
      '',
      `Subtotal: $${Number(invoice.subtotal).toFixed(2)}`,
      `Discount (${invoice.discountPercent}%): -$${Number(invoice.discountAmount).toFixed(2)}`,
      `Tax (${invoice.taxRate}%): $${Number(invoice.taxAmount).toFixed(2)}`,
      `Total: $${Number(invoice.total).toFixed(2)}`,
    ];

    const result = await this.mailService.sendInvoiceEmail(to, subject, html, textLines.join('\n'));
    await this.activityService.log({
      userId: user.id,
      userName: user.name,
      role: user.role,
      action: 'INVOICE_EMAILED',
      entityType: 'invoice',
      entityId: String(id),
      description: `Invoice ${invoice.invoiceNumber} emailed to ${to}${result.simulated ? ' (simulated)' : ''}`,
    });
    return { sent: true, to, simulated: result.simulated };
  }
}
