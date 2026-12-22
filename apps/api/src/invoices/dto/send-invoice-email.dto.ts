import { IsEmail, IsOptional } from 'class-validator';

export class SendInvoiceEmailDto {
  @IsOptional()
  @IsEmail({}, { message: 'Enter a valid email address' })
  to?: string;
}
