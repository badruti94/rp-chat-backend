import { Inject, Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Response } from 'express';
import { WINSTON_MODULE_PROVIDER } from 'nest-winston';
import { RequestWithRequestId } from 'src/Commons/interface/http';
import { Logger } from 'winston';

@Injectable()
export class LoggerMiddleware implements NestMiddleware {
  constructor(
    @Inject(WINSTON_MODULE_PROVIDER) private readonly logger: Logger,
  ) {}

  use(req: RequestWithRequestId, res: Response, next: NextFunction) {
    const { method, originalUrl } = req;
    const startTime = Date.now();

    res.on('finish', () => {
      const { statusCode } = res;
      const responseTime = Date.now() - startTime;

      this.logger.info('HTTP Request', {
        statusCode: statusCode,
        durationMs: responseTime,
        requestId: req.requestId,
        method,
        path: originalUrl,
      });
    });

    next();
  }
}
