import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { Role } from '../common/enums/role.enum';
import { User } from '../database/entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateUserDto } from './dto/update-user.dto';

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  createdAt: Date;
}

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly repo: Repository<User>) {}

  findByEmailWithPassword(email: string): Promise<User | null> {
    return this.repo
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('LOWER(user.email) = :email', { email: email.toLowerCase() })
      .getOne();
  }

  findById(id: number): Promise<User | null> {
    return this.repo.findOneBy({ id });
  }

  list(): Promise<User[]> {
    return this.repo.find({ order: { id: 'ASC' } });
  }

  toPublic(user: User): PublicUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt,
    };
  }

  async create(dto: CreateUserDto): Promise<PublicUser> {
    const email = dto.email.trim().toLowerCase();
    await this.ensureEmailAvailable(email);
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = this.repo.create({
      name: dto.name.trim(),
      email,
      passwordHash,
      role: dto.role,
      isActive: dto.isActive === undefined ? true : dto.isActive,
    });
    return this.toPublic(await this.repo.save(user));
  }

  async update(id: number, dto: UpdateUserDto): Promise<PublicUser> {
    const user = await this.repo.findOneBy({ id });
    if (!user) throw new NotFoundException('User not found');
    if (dto.email !== undefined) {
      const email = dto.email.trim().toLowerCase();
      await this.ensureEmailAvailable(email, id);
      user.email = email;
    }
    if (dto.name !== undefined) user.name = dto.name.trim();
    if (dto.role !== undefined) user.role = dto.role;
    if (dto.isActive !== undefined) user.isActive = dto.isActive;
    if (dto.password) user.passwordHash = await bcrypt.hash(dto.password, 10);
    return this.toPublic(await this.repo.save(user));
  }

  async updateProfile(userId: number, dto: UpdateProfileDto): Promise<PublicUser> {
    const user = await this.repo
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.id = :id', { id: userId })
      .getOne();
    if (!user) throw new NotFoundException('User not found');

    if (dto.email !== undefined) {
      const email = dto.email.trim().toLowerCase();
      await this.ensureEmailAvailable(email, userId);
      user.email = email;
    }
    if (dto.name !== undefined) user.name = dto.name.trim();

    if (dto.newPassword) {
      if (!dto.currentPassword) {
        throw new BadRequestException({
          statusCode: 400,
          message: 'Current password is required to set a new password',
          fields: { currentPassword: 'Current password is required' },
        });
      }
      const matches = await bcrypt.compare(dto.currentPassword, user.passwordHash);
      if (!matches) {
        throw new BadRequestException({
          statusCode: 400,
          message: 'Current password is incorrect',
          fields: { currentPassword: 'Incorrect password' },
        });
      }
      user.passwordHash = await bcrypt.hash(dto.newPassword, 10);
    }

    const saved = await this.repo.save(user);
    return this.toPublic(saved);
  }

  private async ensureEmailAvailable(email: string, ignoreId?: number): Promise<void> {
    const existing = await this.findByEmailWithPassword(email);
    if (existing && existing.id !== ignoreId) {
      throw new ConflictException({
        statusCode: 409,
        message: 'Email is already registered',
        fields: { email: 'This email is already in use' },
      });
    }
  }
}
