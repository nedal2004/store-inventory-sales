import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { Transporter } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter | null = null;

  constructor(private readonly config: ConfigService) {
    const host = config.get<string>('SMTP_HOST');
    if (host) {
      this.transporter = nodemailer.createTransport({
        host,
        port: Number(config.get('SMTP_PORT')) || 587,
        secure: String(config.get('SMTP_SECURE')) === 'true',
        auth: config.get('SMTP_USER')
          ? { user: config.get<string>('SMTP_USER'), pass: config.get<string>('SMTP_PASS') }
          : undefined,
      });
    }
  }

  async sendInvoiceEmail(to: string, subject: string, html: string, text: string): Promise<{ simulated: boolean }> {
    if (!this.transporter) {
      this.logger.log(`[email simulated] to=${to} subject="${subject}"`);
      this.logger.log(text);
      return { simulated: true };
    }
    await this.transporter.sendMail({
      from: this.config.get<string>('MAIL_FROM') || 'Store <no-reply@store.local>',
      to,
      subject,
      html,
      text,
    });
    return { simulated: false };
  }
}
