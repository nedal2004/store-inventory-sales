import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ActivityService } from '../activity/activity.service';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { normalizePage, normalizePageSize, paginate } from '../common/utils/pagination';
import { Customer } from '../database/entities/customer.entity';
import { Invoice } from '../database/entities/invoice.entity';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { QueryCustomersDto } from './dto/query-customers.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';

@Injectable()
export class CustomersService {
  constructor(
    @InjectRepository(Customer) private readonly repo: Repository<Customer>,
    @InjectRepository(Invoice) private readonly invoiceRepo: Repository<Invoice>,
    private readonly activity: ActivityService,
  ) {}

  async list(query: QueryCustomersDto) {
    const page = normalizePage(query.page);
    const pageSize = normalizePageSize(query.pageSize, 10);
    const qb = this.repo.createQueryBuilder('customer');
    if (query.search && query.search.trim()) {
      const s = `%${query.search.trim().toLowerCase()}%`;
      qb.where('(LOWER(customer.name) LIKE :s OR LOWER(COALESCE(customer.phone, \'\')) LIKE :s OR LOWER(COALESCE(customer.email, \'\')) LIKE :s)', { s });
    }
    qb.orderBy('customer.name', 'ASC');
    const totalItems = await qb.getCount();
    const items = await qb.skip((page - 1) * pageSize).take(pageSize).getMany();
    return paginate(items, page, pageSize, totalItems);
  }

  async findOne(id: number) {
    const customer = await this.repo.findOneBy({ id });
    if (!customer) throw new NotFoundException('Customer not found');
    const invoices = await this.invoiceRepo.find({
      where: { customerId: id },
      order: { createdAt: 'DESC', id: 'DESC' },
      take: 50,
    });
    return { ...customer, invoices };
  }

  async create(dto: CreateCustomerDto, user: AuthUser): Promise<Customer> {
    const customer = await this.repo.save(
      this.repo.create({
        name: dto.name.trim(),
        phone: dto.phone?.trim() || null,
        email: dto.email?.trim().toLowerCase() || null,
        address: dto.address?.trim() || null,
        notes: dto.notes?.trim() || null,
      }),
    );
    await this.activity.log({ userId: user.id, userName: user.name, role: user.role, action: 'CUSTOMER_CREATED', entityType: 'customer', entityId: String(customer.id), description: `Created customer "${customer.name}"` });
    return customer;
  }

  async update(id: number, dto: UpdateCustomerDto, user: AuthUser): Promise<Customer> {
    const customer = await this.repo.findOneBy({ id });
    if (!customer) throw new NotFoundException('Customer not found');
    if (dto.name !== undefined) customer.name = dto.name.trim();
    if (dto.phone !== undefined) customer.phone = dto.phone?.trim() || null;
    if (dto.email !== undefined) customer.email = dto.email?.trim().toLowerCase() || null;
    if (dto.address !== undefined) customer.address = dto.address?.trim() || null;
    if (dto.notes !== undefined) customer.notes = dto.notes?.trim() || null;
    const saved = await this.repo.save(customer);
    await this.activity.log({ userId: user.id, userName: user.name, role: user.role, action: 'CUSTOMER_UPDATED', entityType: 'customer', entityId: String(saved.id), description: `Updated customer "${saved.name}"` });
    return saved;
  }

  async remove(id: number, user: AuthUser) {
    const customer = await this.repo.findOneBy({ id });
    if (!customer) throw new NotFoundException('Customer not found');
    const invoiceCount = await this.invoiceRepo.count({ where: { customerId: id } });
    if (invoiceCount > 0) {
      throw new ConflictException(`Cannot delete customer "${customer.name}": ${invoiceCount} invoice(s) reference it`);
    }
    await this.repo.delete(id);
    await this.activity.log({ userId: user.id, userName: user.name, role: user.role, action: 'CUSTOMER_DELETED', entityType: 'customer', entityId: String(id), description: `Deleted customer "${customer.name}"` });
    return { deleted: true, id };
  }
}
