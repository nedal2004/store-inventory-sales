import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { ExchangeRateService } from './exchange-rate.service';

@Controller('integrations')
@UseGuards(JwtAuthGuard)
export class IntegrationsController {
  constructor(private readonly exchangeRateService: ExchangeRateService) {}

  @Get('exchange-rate')
  getExchangeRate(@Query('force') force?: string) {
    return this.exchangeRateService.getRate(force === 'true');
  }
}
