import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Invoice } from '../database/entities/invoice.entity';
import { Product } from '../database/entities/product.entity';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

@Module({
  imports: [TypeOrmModule.forFeature([Invoice, Product])],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
