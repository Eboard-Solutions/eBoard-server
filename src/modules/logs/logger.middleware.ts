import { Injectable, NestMiddleware } from '@nestjs/common';
import { LogsService } from './logs.service';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class LoggerMiddleware implements NestMiddleware {
  constructor(private readonly logsService: LogsService) {}

  async use(req: Request, res: Response, next: NextFunction) {
    //log each incoming request
    await this.logsService.logRequest(
      req.method,
      req.originalUrl,
      req.ip || 'unknown',
      req.body,
    );
    next();
  }
}
