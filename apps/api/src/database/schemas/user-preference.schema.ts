import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ collection: 'user_preferences', timestamps: true })
export class UserPreference {
  @Prop({ required: true, unique: true, index: true })
  userId: number;

  @Prop({ default: 'light' })
  theme: string;

  @Prop({ default: 10 })
  pageSize: number;

  @Prop({ default: 'base' })
  displayCurrency: string;
}

export const UserPreferenceSchema = SchemaFactory.createForClass(UserPreference);
