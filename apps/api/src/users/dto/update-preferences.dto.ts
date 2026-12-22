import { IsIn, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdatePreferencesDto {
  @IsOptional()
  @IsIn(['light', 'dark'])
  theme?: 'light' | 'dark';

  @IsOptional()
  @Type(() => Number)
  @IsIn([10, 20, 50])
  pageSize?: number;

  @IsOptional()
  @IsIn(['base', 'second'])
  displayCurrency?: 'base' | 'second';
}
