import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { InjectRepository } from '@nestjs/typeorm';
import { Model, Types } from 'mongoose';
import { Repository } from 'typeorm';
import { Role } from '../common/enums/role.enum';
import { Notification } from '../database/schemas/notification.schema';
import { User } from '../database/entities/user.entity';

export interface LowStockProduct {
  id: number;
  name: string;
  quantity: number;
  minQuantity: number;
}

export interface CreateNotificationInput {
  type?: string;
  title: string;
  message: string;
  productId?: number;
  link?: string;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectModel(Notification.name) private readonly model: Model<Notification>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
  ) {}

  async create(userId: number, input: CreateNotificationInput) {
    const doc = await this.model.create({
      userId,
      type: input.type || 'SYSTEM',
      title: input.title,
      message: input.message,
      productId: input.productId ?? null,
      link: input.link ?? null,
      isRead: false,
    });
    return this.toPublic(doc.toObject());
  }

  /**
   * Creates (or refreshes) an unread low-stock notification for every active admin.
   * Never throws: notification problems must not break a sale.
   */
  async notifyLowStock(products: LowStockProduct[]): Promise<void> {
    if (!products || products.length === 0) return;
    try {
      const admins = await this.userRepo.find({ where: { role: Role.ADMIN, isActive: true } });
      for (const admin of admins) {
        for (const product of products) {
          const message = `"${product.name}" is at ${product.quantity} (minimum ${product.minQuantity}).`;
          const existing = await this.model
            .findOne({ userId: admin.id, type: 'LOW_STOCK', productId: product.id, isRead: false })
            .exec();
          if (existing) {
            existing.title = 'Low stock alert';
            existing.message = message;
            existing.link = `/products/${product.id}`;
            await existing.save();
          } else {
            await this.model.create({
              userId: admin.id,
              type: 'LOW_STOCK',
              title: 'Low stock alert',
              message,
              productId: product.id,
              link: `/products/${product.id}`,
              isRead: false,
            });
          }
        }
      }
    } catch (error) {
      this.logger.warn(`Could not create low-stock notifications: ${(error as Error).message}`);
    }
  }

  async list(userId: number) {
    const [docs, unreadCount] = await Promise.all([
      this.model.find({ userId }).sort({ createdAt: -1 }).limit(100).lean().exec(),
      this.model.countDocuments({ userId, isRead: false }).exec(),
    ]);
    return { items: docs.map((doc: any) => this.toPublic(doc)), unreadCount };
  }

  async markRead(userId: number, id: string) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Notification not found');
    const doc = await this.model
      .findOneAndUpdate({ _id: id, userId }, { isRead: true }, { new: true })
      .lean()
      .exec();
    if (!doc) throw new NotFoundException('Notification not found');
    return this.toPublic(doc as any);
  }

  async markAllRead(userId: number) {
    await this.model.updateMany({ userId, isRead: false }, { isRead: true }).exec();
    return { success: true };
  }

  private toPublic(doc: any) {
    return {
      id: String(doc._id),
      userId: doc.userId,
      type: doc.type,
      title: doc.title,
      message: doc.message,
      productId: doc.productId ?? null,
      link: doc.link ?? null,
      isRead: Boolean(doc.isRead),
      createdAt: doc.createdAt,
    };
  }
}
