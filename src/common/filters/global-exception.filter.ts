import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response, Request } from 'express';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionHandler');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const statusCode = this.getStatusCode(exception);
    const errorResponse = this.buildErrorResponse(
      exception,
      request,
      statusCode,
    );

    //log error details
    this.logException(exception, request, statusCode);

    response.status(statusCode).json(errorResponse);
  }

  private getStatusCode(exception: unknown): number {
    if (exception instanceof HttpException) {
      return exception.getStatus();
    }
    return HttpStatus.INTERNAL_SERVER_ERROR;
  }

  private buildErrorResponse(
    exception: unknown,
    request: Request,
    statusCode: number,
  ) {
    let errorMessage = 'Internal server error';
    let errorType = 'InternalServerError';

    if (exception instanceof HttpException) {
      const exceptionResponse = exception.getResponse();
      errorMessage =
        typeof exceptionResponse === 'string'
          ? exceptionResponse
          : (exceptionResponse as { message: string }).message;
      errorType = exception.name;
    } else if (exception instanceof Error) {
      errorMessage = exception.message;
      errorType = exception.name;
    }

    return {
      statusCode,
      error: errorType,
      message: errorMessage,
      path: request.url,
      method: request.method,
      timestamp: new Date().toISOString(),
    };
  }

  private logException(
    exception: unknown,
    request: Request,
    statusCode: number,
  ) {
    const userId =
      (request as Request & { user?: { userId: string } }).user?.userId ||
      'anonymous';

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
      this.logger.error(`Exception occcured - ${JSON.stringify(logDetails)}`);
    }
  }
}
