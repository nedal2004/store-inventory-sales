import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Customer } from '../database/entities/customer.entity';
import { Invoice } from '../database/entities/invoice.entity';
import { InvoiceItem } from '../database/entities/invoice-item.entity';
import { Product } from '../database/entities/product.entity';
import { StockMovement } from '../database/entities/stock-movement.entity';
import { IntegrationsModule } from '../integrations/integrations.module';
import { MailModule } from '../mail/mail.module';
import { InvoicesController } from './invoices.controller';
import { InvoicesService } from './invoices.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Invoice, InvoiceItem, Product, StockMovement, Customer]),
    IntegrationsModule,
    MailModule,
  ],
  controllers: [InvoicesController],
  providers: [InvoicesService],
  exports: [InvoicesService],
})
export class InvoicesModule {}
