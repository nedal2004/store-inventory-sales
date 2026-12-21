import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ReportsService } from './reports.service';

@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('stock')
  @Roles(Role.ADMIN, Role.ACCOUNTANT)
  stockReport() {
    return this.reportsService.getStockReport();
  }

  @Get('reorder-drafts')
  @Roles(Role.ADMIN, Role.ACCOUNTANT)
  drafts() {
    return this.reportsService.listReorderDrafts();
  }

  @Post('reorder-draft')
  @Roles(Role.ADMIN)
  createDraft(@CurrentUser() user: AuthUser) {
    return this.reportsService.createReorderDraft(user.id);
  }
}
