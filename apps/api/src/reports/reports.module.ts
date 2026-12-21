import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Invoice } from '../database/entities/invoice.entity';
import { InvoiceItem } from '../database/entities/invoice-item.entity';
import { Product } from '../database/entities/product.entity';
import { PurchaseDraft } from '../database/entities/purchase-draft.entity';
import { PurchaseDraftItem } from '../database/entities/purchase-draft-item.entity';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';

@Module({
  imports: [TypeOrmModule.forFeature([Product, Invoice, InvoiceItem, PurchaseDraft, PurchaseDraftItem])],
  controllers: [ReportsController],
  providers: [ReportsService],
})
export class ReportsModule {}
