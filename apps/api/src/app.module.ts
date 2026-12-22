import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { BadRequestException, MiddlewareConsumer, Module, NestModule, ValidationPipe } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { MongooseModule } from '@nestjs/mongoose';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivityModule } from './activity/activity.module';
import { AuthModule } from './auth/auth.module';
import { CategoriesModule } from './categories/categories.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { RequestLoggerMiddleware } from './common/middleware/request-logger.middleware';
import { flattenValidationErrors } from './common/utils/validation-errors';
import { CustomersModule } from './customers/customers.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { ENTITIES } from './database/entities';
import { IntegrationsModule } from './integrations/integrations.module';
import { InvoicesModule } from './invoices/invoices.module';
import { NotificationsModule } from './notifications/notifications.module';
import { ProductsModule } from './products/products.module';
import { ReportsModule } from './reports/reports.module';
import { SuppliersModule } from './suppliers/suppliers.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['.env'] }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const url = (config.get<string>('DATABASE_URL') || '').trim();
        if (url) {
          return {
            type: 'postgres' as const,
            url,
            entities: ENTITIES,
            synchronize: true,
          };
        }
        const dbPath = config.get<string>('SQLITE_PATH') || 'data/store.sqljs';
        if (dbPath !== ':memory:') {
          mkdirSync(dirname(dbPath), { recursive: true });
        }
        return {
          type: 'sqljs' as const,
          autoSave: dbPath !== ':memory:',
          location: dbPath === ':memory:' ? undefined : dbPath,
          entities: ENTITIES,
          synchronize: true,
        };
      },
    }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('MONGODB_URI') || 'mongodb://localhost:27017/store_inventory',
        serverSelectionTimeoutMS: 5000,
      }),
    }),
    ActivityModule,
    NotificationsModule,
    UsersModule,
    AuthModule,
    CategoriesModule,
    SuppliersModule,
    CustomersModule,
    ProductsModule,
    IntegrationsModule,
    InvoicesModule,
    DashboardModule,
    ReportsModule,
  ],
  providers: [
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        whitelist: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
        exceptionFactory: (errors) => {
          const fields = flattenValidationErrors(errors);
          return new BadRequestException({ statusCode: 400, message: 'Validation failed', fields });
        },
      }),
    },
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestLoggerMiddleware).forRoutes('*');
  }
}
