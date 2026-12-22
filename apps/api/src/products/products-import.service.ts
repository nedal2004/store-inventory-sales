import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { InjectRepository } from '@nestjs/typeorm';
import { Model } from 'mongoose';
import { Repository } from 'typeorm';
import { ActivityService } from '../activity/activity.service';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { roundMoney } from '../common/utils/money';
import { ImportJob } from '../database/schemas/import-job.schema';
import { Category } from '../database/entities/category.entity';
import { Product } from '../database/entities/product.entity';
import { StockMovement } from '../database/entities/stock-movement.entity';
import { Supplier } from '../database/entities/supplier.entity';
import { parseProductCsv, CsvPreview } from './csv-import';
import { ImportConfirmDto } from './dto/import-confirm.dto';

@Injectable()
export class ProductsImportService {
  constructor(
    @InjectRepository(Product) private readonly productRepo: Repository<Product>,
    @InjectRepository(Category) private readonly categoryRepo: Repository<Category>,
    @InjectRepository(Supplier) private readonly supplierRepo: Repository<Supplier>,
    @InjectRepository(StockMovement) private readonly movementRepo: Repository<StockMovement>,
    @InjectModel(ImportJob.name) private readonly jobModel: Model<ImportJob>,
    private readonly activity: ActivityService,
  ) {}

  async preview(csv: string): Promise<CsvPreview> {
    const products = await this.productRepo.find({ select: { id: true, sku: true } });
    const skus = new Set(products.map((p) => p.sku.toLowerCase()));
    try {
      return parseProductCsv(csv, skus);
    } catch (error) {
      throw new BadRequestException((error as Error).message);
    }
  }

  async confirm(user: AuthUser, dto: ImportConfirmDto) {
    const strategy = dto.duplicateStrategy || 'skip';
    const products = await this.productRepo.find();
    const skuMap = new Map(products.map((p) => [p.sku.toLowerCase(), p]));

    let preview: CsvPreview;
    try {
      preview = parseProductCsv(dto.csv, new Set(skuMap.keys()));
    } catch (error) {
      throw new BadRequestException((error as Error).message);
    }

    const categoryMap = new Map((await this.categoryRepo.find()).map((c) => [c.name.toLowerCase(), c]));
    const supplierMap = new Map((await this.supplierRepo.find()).map((s) => [s.name.toLowerCase(), s]));

    const errors: { rowNumber: number; sku?: string; message: string }[] = [];
    let created = 0;
    let updated = 0;
    let skipped = 0;

    for (const row of preview.rows) {
      if (!row.valid) {
        errors.push({ rowNumber: row.rowNumber, sku: row.sku || undefined, message: row.errors.join('; ') });
        continue;
      }
      const categoryId = row.categoryName ? (await this.resolveCategory(row.categoryName, categoryMap)).id : null;
      const supplierId = row.supplierName ? (await this.resolveSupplier(row.supplierName, supplierMap)).id : null;
      const existing = skuMap.get(row.sku.toLowerCase());

      if (existing) {
        if (strategy === 'skip') {
          skipped += 1;
          continue;
        }
        existing.name = row.name;
        if (row.description !== null) existing.description = row.description;
        if (categoryId !== null) existing.categoryId = categoryId;
        if (supplierId !== null) existing.supplierId = supplierId;
        if (row.unitPrice !== null) existing.unitPrice = roundMoney(row.unitPrice);
        if (row.costPrice !== null) existing.costPrice = roundMoney(row.costPrice);
        if (row.minQuantity !== null) existing.minQuantity = row.minQuantity;
        let delta = 0;
        if (row.quantity !== null && row.quantity !== existing.quantity) {
          delta = row.quantity - existing.quantity;
          existing.quantity = row.quantity;
        }
        existing.isActive = true;
        await this.productRepo.save(existing);
        if (delta !== 0) {
          await this.movementRepo.save(
            this.movementRepo.create({ productId: existing.id, userId: user.id, type: 'ADJUSTMENT', quantity: delta, note: 'CSV import update' }),
          );
        }
        updated += 1;
      } else {
        const product = this.productRepo.create({
          sku: row.sku,
          name: row.name,
          description: row.description,
          categoryId,
          supplierId,
          unitPrice: roundMoney(row.unitPrice ?? 0),
          costPrice: roundMoney(row.costPrice ?? 0),
          quantity: row.quantity ?? 0,
          minQuantity: row.minQuantity ?? 0,
          isActive: true,
        });
        const saved = await this.productRepo.save(product);
        skuMap.set(saved.sku.toLowerCase(), saved);
        if (saved.quantity > 0) {
          await this.movementRepo.save(
            this.movementRepo.create({ productId: saved.id, userId: user.id, type: 'IMPORT', quantity: saved.quantity, note: 'CSV import' }),
          );
        }
        created += 1;
      }
    }

    const job = await this.jobModel.create({
      userId: user.id,
      userName: user.name,
      fileName: dto.fileName ?? null,
      totalRows: preview.rows.length,
      created,
      updated,
      skipped,
      errorCount: errors.length,
      errors,
      duplicateStrategy: strategy,
    });
    await this.activity.log({ userId: user.id, userName: user.name, role: user.role, action: 'PRODUCT_IMPORT', entityType: 'import_job', entityId: String(job._id), description: `CSV import: ${created} created, ${updated} updated, ${skipped} skipped, ${errors.length} failed` });

    return { totalRows: preview.rows.length, created, updated, skipped, errors, duplicateStrategy: strategy, jobId: String(job._id) };
  }

  private async resolveCategory(name: string, map: Map<string, Category>): Promise<Category> {
    const key = name.trim().toLowerCase();
    let category = map.get(key);
    if (!category) {
      category = await this.categoryRepo.save(this.categoryRepo.create({ name: name.trim(), description: null }));
      map.set(key, category);
    }
    return category;
  }

  private async resolveSupplier(name: string, map: Map<string, Supplier>): Promise<Supplier> {
    const key = name.trim().toLowerCase();
    let supplier = map.get(key);
    if (!supplier) {
      supplier = await this.supplierRepo.save(this.supplierRepo.create({ name: name.trim(), contactName: null, phone: null, email: null, address: null, notes: null }));
      map.set(key, supplier);
    }
    return supplier;
  }
}
