import { IsNotEmpty, IsString } from 'class-validator';

export class ImportPreviewDto {
  @IsString()
  @IsNotEmpty({ message: 'CSV content is required' })
  csv: string;
}
