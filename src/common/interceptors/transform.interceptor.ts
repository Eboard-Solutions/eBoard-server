import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const response = context.switchToHttp().getResponse();
    const statusCode = response.statusCode;

    return next.handle().pipe(
      map((result) => {
        if (result && result.accessToken) {
          const { user, accessToken, message, ...rest } = result;
          return {
            statusCode,
            message: message || 'Authentication successful',
            data: user || rest,
            accessToken,
          };
        }

        if (
          result &&
          result.data &&
          (result.totalItems !== undefined || result.totalRecords !== undefined)
        ) {
          return {
            statusCode,
            message: result.message || 'Success',
            data: result.data,
            pageSize: result.pageSize,
            totalRecords: result.totalItems || result.totalRecords,
          };
        }

        let customMessage = 'Success';
        let finalData = result;

        if (result && typeof result === 'object') {
          if (result.message) {
            customMessage = result.message;
          }

          if (result.data !== undefined) {
            finalData = result.data;
          } else if (result.message) {
            const { message, ...rest } = result;
            finalData = rest;
          }
        }

        return {
          statusCode: response.statusCode,
          message: customMessage,
          data: finalData,
        };
      }),
    );
  }
}
