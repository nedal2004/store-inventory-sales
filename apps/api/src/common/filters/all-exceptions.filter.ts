import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Response } from 'express';

interface ErrorBody {
  statusCode: number;
  message: string;
  fields?: Record<string, string>;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();
    const body: ErrorBody = { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, message: 'Internal server error' };

    if (exception instanceof HttpException) {
      body.statusCode = exception.getStatus();
      const response = exception.getResponse();
      if (typeof response === 'string') {
        body.message = response;
      } else if (response && typeof response === 'object') {
        const obj = response as Record<string, unknown>;
        if (Array.isArray(obj.message)) {
          body.message = obj.message.map(String).join('; ');
        } else if (typeof obj.message === 'string') {
          body.message = obj.message;
        } else {
          body.message = exception.message;
        }
        if (obj.fields && typeof obj.fields === 'object') {
          body.fields = obj.fields as Record<string, string>;
        }
      }
    } else {
      this.logger.error(exception instanceof Error ? exception.stack || exception.message : String(exception));
    }

    res.status(body.statusCode).json(body);
  }
}
