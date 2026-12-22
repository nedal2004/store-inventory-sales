import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { UserPreference } from '../database/schemas/user-preference.schema';
import { UpdatePreferencesDto } from './dto/update-preferences.dto';

export interface Preferences {
  theme: 'light' | 'dark';
  pageSize: number;
  displayCurrency: 'base' | 'second';
}

const DEFAULTS: Preferences = { theme: 'light', pageSize: 10, displayCurrency: 'base' };

@Injectable()
export class PreferencesService {
  constructor(@InjectModel(UserPreference.name) private readonly model: Model<UserPreference>) {}

  async get(userId: number): Promise<Preferences> {
    const doc = await this.model.findOne({ userId }).lean().exec();
    if (!doc) return { ...DEFAULTS };
    return {
      theme: doc.theme === 'dark' ? 'dark' : 'light',
      pageSize: [10, 20, 50].includes(Number(doc.pageSize)) ? Number(doc.pageSize) : 10,
      displayCurrency: doc.displayCurrency === 'second' ? 'second' : 'base',
    };
  }

  async update(userId: number, dto: UpdatePreferencesDto): Promise<Preferences> {
    const $set: Record<string, unknown> = {};
    if (dto.theme !== undefined) $set.theme = dto.theme;
    if (dto.pageSize !== undefined) $set.pageSize = Number(dto.pageSize);
    if (dto.displayCurrency !== undefined) $set.displayCurrency = dto.displayCurrency;
    await this.model
      .findOneAndUpdate({ userId }, { $set }, { new: true, upsert: true, setDefaultsOnInsert: true })
      .exec();
    return this.get(userId);
  }
}
