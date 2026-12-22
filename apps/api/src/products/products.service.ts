import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ActivityService } from '../activity/activity.service';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { roundMoney } from '../common/utils/money';
import { normalizePage, normalizePageSize, paginate } from '../common/utils/pagination';
import { Category } from '../database/entities/category.entity';
import { InvoiceItem } from '../database/entities/invoice-item.entity';
import { Product } from '../database/entities/product.entity';
import { StockMovement } from '../database/entities/stock-movement.entity';
import { Supplier } from '../database/entities/supplier.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateProductDto } from './dto/create-product.dto';
import { QueryProductsDto } from './dto/query-products.dto';
import { UpdateProductDto } from './dto/update-product.dto';

const SORT_FIELDS = ['name', 'sku', 'unitPrice', 'quantity', 'createdAt', 'updatedAt'];

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product) private readonly repo: Repository<Product>,
    @InjectRepository(Category) private readonly categoryRepo: Repository<Category>,
    @InjectRepository(Supplier) private readonly supplierRepo: Repository<Supplier>,
    @InjectRepository(InvoiceItem) private readonly itemRepo: Repository<InvoiceItem>,
    @InjectRepository(StockMovement) private readonly movementRepo: Repository<StockMovement>,
    private readonly notifications: NotificationsService,
    private readonly activity: ActivityService,
  ) {}

  async list(query: QueryProductsDto) {
    const page = normalizePage(query.page);
    const pageSize = normalizePageSize(query.pageSize, 10);
    const qb = this.repo
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category')
      .leftJoinAndSelect('product.supplier', 'supplier');

    if (query.includeInactive !== 'true') {
      qb.andWhere('product.isActive = :active', { active: true });
    }
    if (query.search && query.search.trim()) {
      const s = `%${query.search.trim().toLowerCase()}%`;
      qb.andWhere('(LOWER(product.name) LIKE :s OR LOWER(product.sku) LIKE :s OR LOWER(COALESCE(product.description, \'\')) LIKE :s)', { s });
    }
    if (query.categoryId) {
      qb.andWhere('product.categoryId = :categoryId', { categoryId: Number(query.categoryId) });
    }
    if (query.supplierId) {
      qb.andWhere('product.supplierId = :supplierId', { supplierId: Number(query.supplierId) });
    }
    if (query.stockStatus === 'out') {
      qb.andWhere('product.quantity <= 0');
    } else if (query.stockStatus === 'low') {
      qb.andWhere('product.quantity > 0 AND product.quantity <= product."minQuantity"');
    } else if (query.stockStatus === 'in') {
      qb.andWhere('product.quantity > product."minQuantity"');
    }

    const sortBy = query.sortBy && SORT_FIELDS.includes(query.sortBy) ? query.sortBy : 'name';
    const sortDir = query.sortDir === 'desc' ? 'DESC' : 'ASC';
    qb.orderBy(`product.${sortBy}`, sortDir);

    const totalItems = await qb.getCount();
    const items = await qb
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getMany();
    return paginate(items, page, pageSize, totalItems);
  }

  async findOne(id: number) {
    const product = await this.repo.findOne({ where: { id }, relations: { category: true, supplier: true } });
    if (!product) throw new NotFoundException('Product not found');
    const recentMovements = await this.movementRepo.find({
      where: { productId: id },
      order: { createdAt: 'DESC', id: 'DESC' },
      take: 20,
    });
    return { ...product, recentMovements };
  }

  async create(dto: CreateProductDto, user: AuthUser) {
    const sku = dto.sku.trim();
    await this.ensureSkuAvailable(sku);
    await this.validateLinks(dto.categoryId, dto.supplierId);
    const product = this.repo.create({
      sku,
      name: dto.name.trim(),
      description: dto.description?.trim() || null,
      categoryId: dto.categoryId ?? null,
      supplierId: dto.supplierId ?? null,
      unitPrice: roundMoney(Number(dto.unitPrice)),
      costPrice: roundMoney(Number(dto.costPrice ?? 0)),
      quantity: Number(dto.quantity ?? 0),
      minQuantity: Number(dto.minQuantity ?? 5),
      isActive: dto.isActive === undefined ? true : dto.isActive,
    });
    const saved = await this.repo.save(product);
    if (saved.quantity > 0) {
      await this.movementRepo.save(
        this.movementRepo.create({ productId: saved.id, userId: user.id, type: 'ADJUSTMENT', quantity: saved.quantity, note: 'Initial stock' }),
      );
    }
    await this.activity.log({ userId: user.id, userName: user.name, role: user.role, action: 'PRODUCT_CREATED', entityType: 'product', entityId: String(saved.id), description: `Created product ${saved.sku} — ${saved.name}` });
    if (saved.isActive && saved.quantity > 0 && saved.quantity <= saved.minQuantity) {
      await this.notifications.notifyLowStock([{ id: saved.id, name: saved.name, quantity: saved.quantity, minQuantity: saved.minQuantity }]);
    }
    return this.findOne(saved.id);
  }

  async update(id: number, dto: UpdateProductDto, user: AuthUser) {
    const product = await this.repo.findOneBy({ id });
    if (!product) throw new NotFoundException('Product not found');
    if (dto.sku !== undefined) {
      const sku = dto.sku.trim();
      if (sku.toLowerCase() !== product.sku.toLowerCase()) {
        await this.ensureSkuAvailable(sku, id);
        product.sku = sku;
      }
    }
    await this.validateLinks(dto.categoryId, dto.supplierId);
    if (dto.name !== undefined) product.name = dto.name.trim();
    if (dto.description !== undefined) product.description = dto.description?.trim() || null;
    if (dto.categoryId !== undefined) product.categoryId = dto.categoryId;
    if (dto.supplierId !== undefined) product.supplierId = dto.supplierId;
    if (dto.unitPrice !== undefined) product.unitPrice = roundMoney(Number(dto.unitPrice));
    if (dto.costPrice !== undefined) product.costPrice = roundMoney(Number(dto.costPrice));
    if (dto.minQuantity !== undefined) product.minQuantity = Number(dto.minQuantity);
    if (dto.isActive !== undefined) product.isActive = dto.isActive;

    let delta = 0;
    if (dto.quantity !== undefined && Number(dto.quantity) !== product.quantity) {
      delta = Number(dto.quantity) - product.quantity;
      product.quantity = Number(dto.quantity);
    }
    const saved = await this.repo.save(product);

    if (delta !== 0) {
      await this.movementRepo.save(
        this.movementRepo.create({ productId: saved.id, userId: user.id, type: 'ADJUSTMENT', quantity: delta, note: 'Manual stock adjustment' }),
      );
      await this.activity.log({ userId: user.id, userName: user.name, role: user.role, action: 'STOCK_ADJUSTED', entityType: 'product', entityId: String(saved.id), description: `Adjusted stock for ${saved.sku} by ${delta > 0 ? '+' : ''}${delta} (now ${saved.quantity})` });
      if (delta < 0 && saved.quantity > 0 && saved.quantity <= saved.minQuantity) {
        await this.notifications.notifyLowStock([{ id: saved.id, name: saved.name, quantity: saved.quantity, minQuantity: saved.minQuantity }]);
      }
    }
    await this.activity.log({ userId: user.id, userName: user.name, role: user.role, action: 'PRODUCT_UPDATED', entityType: 'product', entityId: String(saved.id), description: `Updated product ${saved.sku} — ${saved.name}` });
    return this.findOne(saved.id);
  }

  /**
   * Products with invoice history are deactivated (never deleted) so invoice history stays intact.
   * Products without invoice items are deleted together with their stock movements.
   */
  async remove(id: number, user: AuthUser) {
    const product = await this.repo.findOneBy({ id });
    if (!product) throw new NotFoundException('Product not found');
    const invoiceItemCount = await this.itemRepo.count({ where: { productId: id } });
    if (invoiceItemCount > 0) {
      product.isActive = false;
      await this.repo.save(product);
      await this.activity.log({ userId: user.id, userName: user.name, role: user.role, action: 'PRODUCT_DEACTIVATED', entityType: 'product', entityId: String(product.id), description: `Deactivated product ${product.sku} (it has invoice history)` });
      return {
        deactivated: true,
        deleted: false,
        message: 'Product has invoice history, so it was deactivated instead of deleted.',
        product: await this.findOne(id),
      };
    }
    await this.movementRepo.delete({ productId: id });
    await this.repo.delete(id);
    await this.activity.log({ userId: user.id, userName: user.name, role: user.role, action: 'PRODUCT_DELETED', entityType: 'product', entityId: String(id), description: `Deleted product ${product.sku} — ${product.name}` });
    return { deactivated: false, deleted: true, message: 'Product deleted.' };
  }

  private async ensureSkuAvailable(sku: string, ignoreId?: number): Promise<void> {
    const existing = await this.repo
      .createQueryBuilder('product')
      .where('LOWER(product.sku) = :sku', { sku: sku.toLowerCase() })
      .getOne();
    if (existing && existing.id !== ignoreId) {
      throw new ConflictException({ statusCode: 409, message: `SKU "${sku}" already exists`, fields: { sku: 'This SKU already exists' } });
    }
  }

  private async validateLinks(categoryId?: number | null, supplierId?: number | null): Promise<void> {
    if (categoryId !== undefined && categoryId !== null) {
      const count = await this.categoryRepo.count({ where: { id: categoryId } });
      if (count === 0) {
        throw new BadRequestException({ statusCode: 400, message: 'Selected category does not exist', fields: { categoryId: 'Category not found' } });
      }
    }
    if (supplierId !== undefined && supplierId !== null) {
      const count = await this.supplierRepo.count({ where: { id: supplierId } });
      if (count === 0) {
        throw new BadRequestException({ statusCode: 400, message: 'Selected supplier does not exist', fields: { supplierId: 'Supplier not found' } });
      }
    }
  }
}
