import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

export interface ImportJobError {
  rowNumber: number;
  sku?: string;
  message: string;
}

@Schema({ collection: 'import_jobs', timestamps: true })
export class ImportJob {
  @Prop({ required: true, index: true })
  userId: number;

  @Prop()
  userName: string;

  @Prop()
  fileName: string;

  @Prop({ required: true })
  totalRows: number;

  @Prop({ default: 0 })
  created: number;

  @Prop({ default: 0 })
  updated: number;

  @Prop({ default: 0 })
  skipped: number;

  @Prop({ default: 0 })
  errorCount: number;

  @Prop({ type: [{ rowNumber: Number, sku: String, message: String }], default: [] })
  errors: ImportJobError[];

  @Prop({ default: 'skip' })
  duplicateStrategy: string;

  createdAt: Date;
  updatedAt: Date;
}

export const ImportJobSchema = SchemaFactory.createForClass(ImportJob);
