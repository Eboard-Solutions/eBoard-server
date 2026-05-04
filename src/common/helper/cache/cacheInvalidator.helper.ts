import { Inject, Logger, Module } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';

export class CacheInvalidators {
  private readonly logger = new Logger('CacheInvalidatorService');
  constructor(
    @Inject(CACHE_MANAGER)
    private readonly cacheManager: Cache,
  ) {}
  async invalidate(baseKey: string, id?: string) {
    const indexKey = `cache:index:${baseKey}`;

    console.log(indexKey);
    if (id) {
      const specificKey = `${baseKey}:${id}`;
      await this.cacheManager.del(specificKey);
      this.logger.debug(`Deleted specific key: ${specificKey}`);
    }

    const trackedKeys = (await this.cacheManager.get<string[]>(indexKey)) || [];

    console.log(trackedKeys);
    if (trackedKeys.length) {
      this.logger.debug(
        ` Clearing ${trackedKeys.length} tracked keys for base "${baseKey}".`,
      );
      for (const key of trackedKeys) {
        await this.cacheManager.del(key);
      }

      await this.cacheManager.del(indexKey);
      this.logger.debug(`Cleared index key: ${indexKey}`);
    } else {
      this.logger.debug(`No tracked keys found for base "${baseKey}".`);
    }
  }
}

@Module({
  providers: [CacheInvalidators],
  exports: [CacheInvalidators],
})
export class CacheInvalidatorsModule {}