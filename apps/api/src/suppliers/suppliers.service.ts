import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ActivityService } from '../activity/activity.service';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { Product } from '../database/entities/product.entity';
import { Supplier } from '../database/entities/supplier.entity';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';

@Injectable()
export class SuppliersService {
  constructor(
    @InjectRepository(Supplier) private readonly repo: Repository<Supplier>,
    @InjectRepository(Product) private readonly productRepo: Repository<Product>,
    private readonly activity: ActivityService,
  ) {}

  list(): Promise<Supplier[]> {
    return this.repo.find({ order: { name: 'ASC' } });
  }

  async create(dto: CreateSupplierDto, user: AuthUser): Promise<Supplier> {
    const supplier = await this.repo.save(
      this.repo.create({
        name: dto.name.trim(),
        contactName: dto.contactName?.trim() || null,
        phone: dto.phone?.trim() || null,
        email: dto.email?.trim().toLowerCase() || null,
        address: dto.address?.trim() || null,
        notes: dto.notes?.trim() || null,
      }),
    );
    await this.activity.log({ userId: user.id, userName: user.name, role: user.role, action: 'SUPPLIER_CREATED', entityType: 'supplier', entityId: String(supplier.id), description: `Created supplier "${supplier.name}"` });
    return supplier;
  }

  async update(id: number, dto: UpdateSupplierDto, user: AuthUser): Promise<Supplier> {
    const supplier = await this.repo.findOneBy({ id });
    if (!supplier) throw new NotFoundException('Supplier not found');
    if (dto.name !== undefined) supplier.name = dto.name.trim();
    if (dto.contactName !== undefined) supplier.contactName = dto.contactName?.trim() || null;
    if (dto.phone !== undefined) supplier.phone = dto.phone?.trim() || null;
    if (dto.email !== undefined) supplier.email = dto.email?.trim().toLowerCase() || null;
    if (dto.address !== undefined) supplier.address = dto.address?.trim() || null;
    if (dto.notes !== undefined) supplier.notes = dto.notes?.trim() || null;
    const saved = await this.repo.save(supplier);
    await this.activity.log({ userId: user.id, userName: user.name, role: user.role, action: 'SUPPLIER_UPDATED', entityType: 'supplier', entityId: String(saved.id), description: `Updated supplier "${saved.name}"` });
    return saved;
  }

  async remove(id: number, user: AuthUser) {
    const supplier = await this.repo.findOneBy({ id });
    if (!supplier) throw new NotFoundException('Supplier not found');
    const productCount = await this.productRepo.count({ where: { supplierId: id } });
    if (productCount > 0) {
      throw new ConflictException(`Cannot delete supplier "${supplier.name}": ${productCount} product(s) still use it`);
    }
    await this.repo.delete(id);
    await this.activity.log({ userId: user.id, userName: user.name, role: user.role, action: 'SUPPLIER_DELETED', entityType: 'supplier', entityId: String(id), description: `Deleted supplier "${supplier.name}"` });
    return { deleted: true, id };
  }
}
