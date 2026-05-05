import { Cache, CACHE_MANAGER } from '@nestjs/cache-manager';
import {
  Injectable,
  Inject,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
  applyDecorators,
  UseInterceptors,
  SetMetadata,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable()
export class CustomCacheInterceptor implements NestInterceptor {
  private readonly logger = new Logger(CustomCacheInterceptor.name);

  constructor(
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private configService: ConfigService,
  ) {}

  private generateCacheKey(baseKey: string, request: any): string {
    const params = request.params || {};
    const query = request.query || {};

    let finalCacheKey = baseKey;

    // Add route parameters if they exist
    const paramKeys = Object.keys(params);
    if (paramKeys.length > 0) {
      const paramString = paramKeys
        .sort() // Sort to ensure consistent key generation
        .map((key) => `${key}:${params[key]}`)
        .join(':');
      finalCacheKey += `:${paramString}`;
    }

    // Add query parameters if they exist
    const queryKeys = Object.keys(query);
    if (queryKeys.length > 0) {
      const queryString = queryKeys
        .sort() // Sort to ensure consistent key generation
        .map((key) => `${key}:${query[key]}`)
        .join(':');
      finalCacheKey += `:${queryString}`;
    }

    return finalCacheKey;
  }

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<any>> {
    const ttl = this.configService.get<number>('T_TTL') || 60000;
    const request = context.switchToHttp().getRequest();

    // Get cache key from metadata attached by decorator or fallback
    const handler = context.getHandler();
    const baseKey = Reflect.getMetadata('cache_key', handler) || 'default_key';
    const finalCacheKey = this.generateCacheKey(baseKey, request);

    this.logger.debug(`🔍 Checking cache for key: ${finalCacheKey}`);
    const cached = await this.cacheManager.get(finalCacheKey);

    if (cached) {
      this.logger.debug(`Cache HIT for key: ${finalCacheKey}`);
      return of(cached);
    }

    this.logger.debug(`Cache MISS for key: ${finalCacheKey}`);

    return next.handle().pipe(
      tap(async (data) => {
        try {
          // Save the response to cache
          await this.cacheManager.set(finalCacheKey, data, ttl);
          this.logger.debug(
            `Cached key: ${finalCacheKey} with TTL: ${ttl}ms, Data size: ${JSON.stringify(data)?.length} chars`,
          );

          // Build the index key for this cache group
          const baseKey =
            Reflect.getMetadata('cache_key', context.getHandler()) ||
            'default_key';
          const indexKey = `cache:index:${baseKey}`;

          // Fetch the existing tracked keys for this baseKey
          const existingKeys =
            (await this.cacheManager.get<string[]>(indexKey)) || [];

          // If this key isn't already tracked, add it
          if (!existingKeys.includes(finalCacheKey)) {
            existingKeys.push(finalCacheKey);
            await this.cacheManager.set(indexKey, existingKeys);
            this.logger.debug(
              `Added key "${finalCacheKey}" to tracked index "${indexKey}".`,
            );
          } else {
            this.logger.debug(
              `Key "${finalCacheKey}" already tracked in "${indexKey}".`,
            );
          }

          // Verification (optional)
          const verify = await this.cacheManager.get(finalCacheKey);
          this.logger.debug(
            `Cache verification for "${finalCacheKey}": ${verify ? 'SUCCESS' : 'FAILED'}`,
          );
        } catch (err) {
          this.logger.error(`Error caching ${finalCacheKey}: ${err.message}`);
        }
      }),
    );
  }
}

export function Cached(key: string) {
  return applyDecorators(
    SetMetadata('cache_key', key),
    UseInterceptors(CustomCacheInterceptor),
  );
}