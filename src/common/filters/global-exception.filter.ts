import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response, Request } from 'express';
import { ResponseObject } from '../api-response.model';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionHandler');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const statusCode = this.getStatusCode(exception);
    const errorMessage = this.getErrorMessage(exception);

    this.logException(exception, request, statusCode);

    const errorResponse = new ResponseObject({
      statusCode: statusCode,
      message: errorMessage,
    });

    response.status(statusCode).json(errorResponse);
  }

  private getStatusCode(exception: unknown): number {
    if (exception instanceof HttpException) {
      return exception.getStatus();
    }
    return HttpStatus.INTERNAL_SERVER_ERROR;
  }

  private getErrorMessage(exception: unknown): string {
    let errorMessage = 'Internal server error';

    if (exception instanceof HttpException) {
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const msg = (exceptionResponse as any).message;
        errorMessage = Array.isArray(msg) ? msg[0] : msg;
      } else if (typeof exceptionResponse === 'string') {
        errorMessage = exceptionResponse;
      }
    } else if (exception instanceof Error) {
      errorMessage = exception.message;
    }

    return errorMessage;
  }

  private logException(
    exception: unknown,
    request: Request,
    statusCode: number,
  ) {
    const userId =
      (request as any).user?.userId || (request as any).user?.id || 'anonymous';

    const logDetails = {
      method: request.method,
      url: request.url,
      statusCode,
      userId,
      ip: request.ip,
      userAgent: request.get('user-agent'),
    };

    if (exception instanceof Error) {
      this.logger.error(
        `${exception.message} - ${JSON.stringify(logDetails)}`,
        exception.stack,
      );
    } else {
      this.logger.error(`Exception occurred - ${JSON.stringify(logDetails)}`);
    }
  }
}
