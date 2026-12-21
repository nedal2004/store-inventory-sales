import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ collection: 'activity_logs', timestamps: true })
export class ActivityLog {
  @Prop({ index: true })
  userId: number;

  @Prop()
  userName: string;

  @Prop()
  role: string;

  @Prop({ required: true, index: true })
  action: string;

  @Prop()
  entityType: string;

  @Prop()
  entityId: string;

  @Prop({ required: true })
  description: string;

  @Prop({ type: Object })
  meta: Record<string, unknown>;

  createdAt: Date;
  updatedAt: Date;
}

export const ActivityLogSchema = SchemaFactory.createForClass(ActivityLog);
