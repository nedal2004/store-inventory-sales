import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class ImportConfirmDto {
  @IsString()
  @IsNotEmpty({ message: 'CSV content is required' })
  csv: string;

  @IsOptional()
  @IsIn(['skip', 'update'])
  duplicateStrategy?: 'skip' | 'update';

  @IsOptional()
  @IsString()
  @MaxLength(200)
  fileName?: string;
}
