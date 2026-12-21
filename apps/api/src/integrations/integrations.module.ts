import { Module } from '@nestjs/common';
import { ExchangeRateService } from './exchange-rate.service';
import { IntegrationsController } from './integrations.controller';

@Module({
  controllers: [IntegrationsController],
  providers: [ExchangeRateService],
  exports: [ExchangeRateService],
})
export class IntegrationsModule {}
