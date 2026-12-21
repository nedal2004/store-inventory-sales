import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Category } from '../database/entities/category.entity';
import { InvoiceItem } from '../database/entities/invoice-item.entity';
import { Product } from '../database/entities/product.entity';
import { StockMovement } from '../database/entities/stock-movement.entity';
import { Supplier } from '../database/entities/supplier.entity';
import { ImportJob, ImportJobSchema } from '../database/schemas/import-job.schema';
import { ProductsController } from './products.controller';
import { ProductsImportService } from './products-import.service';
import { ProductsService } from './products.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Product, Category, Supplier, InvoiceItem, StockMovement]),
    MongooseModule.forFeature([{ name: ImportJob.name, schema: ImportJobSchema }]),
  ],
  controllers: [ProductsController],
  providers: [ProductsService, ProductsImportService],
  exports: [ProductsService],
})
export class ProductsModule {}
