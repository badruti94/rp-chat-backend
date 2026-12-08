import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Inject,
} from '@nestjs/common';
import { WINSTON_MODULE_PROVIDER } from 'nest-winston';
import { RequestWithRequestId } from '../interface/http';
import { Logger } from 'winston';
import { Response } from 'express';

@Catch()
export class HttExceptionfilter implements ExceptionFilter {
  constructor(
    @Inject(WINSTON_MODULE_PROVIDER) private readonly logger: Logger,
  ) {}

  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<RequestWithRequestId>();

    let status: number;
    let exceptionResponses: unknown;
    let errorName: string;
    let message: string | undefined;
    let stack: string | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      exceptionResponses = exception.getResponse();
      errorName = exception.name;
      message = exception.message;
      stack = exception.stack;
    } else {
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      exceptionResponses = 'Internal Server Error';
      errorName = 'Internal Server Error';
      message = undefined;
      stack = exception instanceof Error ? exception.stack : undefined;
    }

    this.logger.error('Request Error', {
      requestId: request.requestId,
      errorName,
      statusCode: status,
      method: request.method,
      path: request.originalUrl,
      message,
      stack,
    });

    const topLevelMessage =
      message ??
      (typeof exceptionResponses === 'object' &&
      exceptionResponses !== null &&
      'message' in exceptionResponses
        ? String(exceptionResponses.message)
        : typeof exceptionResponses === 'string'
          ? exceptionResponses
          : undefined);

    response.status(status).json({
      success: false,
      statusCode: status,
      path: request.url,
      timestamp: new Date().toISOString(),
      message: topLevelMessage ?? 'Terjadi kesalahan pada server',
      error:
        typeof exceptionResponses === 'object'
          ? exceptionResponses
          : { message: exceptionResponses },
    });
  }
}
