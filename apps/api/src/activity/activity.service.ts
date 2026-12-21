import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ActivityLog } from '../database/schemas/activity-log.schema';
import { escapeRegex, isDateOnly, normalizePage, normalizePageSize, paginate } from '../common/utils/pagination';
import { ActivityQueryDto } from './dto/activity-query.dto';

export interface ActivityLogInput {
  userId?: number;
  userName?: string;
  role?: string;
  action: string;
  entityType?: string;
  entityId?: string;
  description: string;
  meta?: Record<string, unknown>;
}

@Injectable()
export class ActivityService {
  private readonly logger = new Logger(ActivityService.name);

  constructor(@InjectModel(ActivityLog.name) private readonly model: Model<ActivityLog>) {}

  async log(entry: ActivityLogInput): Promise<void> {
    try {
      await this.model.create({
        userId: entry.userId ?? null,
        userName: entry.userName ?? 'System',
        role: entry.role ?? null,
        action: entry.action,
        entityType: entry.entityType ?? null,
        entityId: entry.entityId ?? null,
        description: entry.description,
        meta: entry.meta ?? null,
      });
    } catch (error) {
      this.logger.warn(`Could not write activity log: ${(error as Error).message}`);
    }
  }

  async list(query: ActivityQueryDto) {
    const page = normalizePage(query.page);
    const pageSize = normalizePageSize(query.pageSize, 20);
    const filter: Record<string, unknown> = {};
    if (query.userId) filter.userId = Number(query.userId);
    if (query.action) filter.action = query.action;
    if (query.search && query.search.trim()) {
      const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
      filter.$or = [{ description: regex }, { userName: regex }, { action: regex }];
    }
    if (query.from || query.to) {
      const createdAt: Record<string, Date> = {};
      if (query.from) createdAt.$gte = new Date(query.from);
      if (query.to) {
        createdAt.$lte = new Date(isDateOnly(query.to) ? `${query.to}T23:59:59.999` : query.to);
      }
      filter.createdAt = createdAt;
    }

    const [docs, totalItems] = await Promise.all([
      this.model
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .lean()
        .exec(),
      this.model.countDocuments(filter).exec(),
    ]);

    const items = docs.map((doc: any) => ({
      id: String(doc._id),
      userId: doc.userId ?? null,
      userName: doc.userName || 'System',
      role: doc.role ?? null,
      action: doc.action,
      entityType: doc.entityType ?? null,
      entityId: doc.entityId ?? null,
      description: doc.description,
      createdAt: doc.createdAt,
    }));

    return paginate(items, page, pageSize, totalItems);
  }
}
