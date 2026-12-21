import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, UseGuards } from '@nestjs/common';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { QueryInvoicesDto } from './dto/query-invoices.dto';
import { SendInvoiceEmailDto } from './dto/send-invoice-email.dto';
import { InvoicesService } from './invoices.service';

@Controller('invoices')
@UseGuards(JwtAuthGuard, RolesGuard)
export class InvoicesController {
  constructor(private readonly invoicesService: InvoicesService) {}

  @Post()
  @Roles(Role.ADMIN, Role.CASHIER)
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateInvoiceDto) {
    return this.invoicesService.create(user, dto);
  }

  @Get()
  list(@Query() query: QueryInvoicesDto) {
    return this.invoicesService.list(query);
  }

  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number) {
    return this.invoicesService.getById(id);
  }

  @Post(':id/cancel')
  @Roles(Role.ADMIN)
  cancel(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthUser) {
    return this.invoicesService.cancel(id, user);
  }

  @Post(':id/send-email')
  @Roles(Role.ADMIN, Role.CASHIER)
  sendEmail(@Param('id', ParseIntPipe) id: number, @Body() dto: SendInvoiceEmailDto, @CurrentUser() user: AuthUser) {
    return this.invoicesService.sendEmail(id, user, dto);
  }
}
