import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ActivityService } from '../activity/activity.service';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { Category } from '../database/entities/category.entity';
import { Product } from '../database/entities/product.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category) private readonly repo: Repository<Category>,
    @InjectRepository(Product) private readonly productRepo: Repository<Product>,
    private readonly activity: ActivityService,
  ) {}

  list(): Promise<Category[]> {
    return this.repo.find({ order: { name: 'ASC' } });
  }

  async create(dto: CreateCategoryDto, user: AuthUser): Promise<Category> {
    const name = dto.name.trim();
    await this.ensureNameAvailable(name);
    const category = await this.repo.save(this.repo.create({ name, description: dto.description?.trim() || null }));
    await this.activity.log({ userId: user.id, userName: user.name, role: user.role, action: 'CATEGORY_CREATED', entityType: 'category', entityId: String(category.id), description: `Created category "${category.name}"` });
    return category;
  }

  async update(id: number, dto: UpdateCategoryDto, user: AuthUser): Promise<Category> {
    const category = await this.repo.findOneBy({ id });
    if (!category) throw new NotFoundException('Category not found');
    if (dto.name !== undefined) {
      const name = dto.name.trim();
      await this.ensureNameAvailable(name, id);
      category.name = name;
    }
    if (dto.description !== undefined) category.description = dto.description?.trim() || null;
    const saved = await this.repo.save(category);
    await this.activity.log({ userId: user.id, userName: user.name, role: user.role, action: 'CATEGORY_UPDATED', entityType: 'category', entityId: String(saved.id), description: `Updated category "${saved.name}"` });
    return saved;
  }

  async remove(id: number, user: AuthUser) {
    const category = await this.repo.findOneBy({ id });
    if (!category) throw new NotFoundException('Category not found');
    const productCount = await this.productRepo.count({ where: { categoryId: id } });
    if (productCount > 0) {
      throw new ConflictException(`Cannot delete category "${category.name}": ${productCount} product(s) still use it`);
    }
    await this.repo.delete(id);
    await this.activity.log({ userId: user.id, userName: user.name, role: user.role, action: 'CATEGORY_DELETED', entityType: 'category', entityId: String(id), description: `Deleted category "${category.name}"` });
    return { deleted: true, id };
  }

  private async ensureNameAvailable(name: string, ignoreId?: number): Promise<void> {
    const existing = await this.repo
      .createQueryBuilder('category')
      .where('LOWER(category.name) = :name', { name: name.toLowerCase() })
      .getOne();
    if (existing && existing.id !== ignoreId) {
      throw new ConflictException({ statusCode: 409, message: 'A category with this name already exists', fields: { name: 'Category name already exists' } });
    }
  }
}
