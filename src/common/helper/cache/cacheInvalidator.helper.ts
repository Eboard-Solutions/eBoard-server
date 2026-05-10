import { Inject, Logger, Module } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';

// Hard ceiling on how long any single cache operation may take. If Redis is
// slow / unreachable we don't want the HTTP request to inherit that latency —
// 30s axios timeouts traced to this exact path were the user-visible symptom.
const CACHE_OP_TIMEOUT_MS = 1500;

function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T | undefined> {
  return new Promise<T | undefined>((resolve) => {
    const t = setTimeout(() => {
      // eslint-disable-next-line no-console
      console.warn(`[cache] ${label} timed out after ${ms}ms — skipping`);
      resolve(undefined);
    }, ms);
    p.then(
      (v) => { clearTimeout(t); resolve(v); },
      (e) => {
        clearTimeout(t);
        // eslint-disable-next-line no-console
        console.warn(`[cache] ${label} failed:`, e?.message ?? e);
        resolve(undefined);
      },
    );
  });
}

export class CacheInvalidators {
  private readonly logger = new Logger('CacheInvalidatorService');
  constructor(
    @Inject(CACHE_MANAGER)
    private readonly cacheManager: Cache,
  ) {}

  /**
   * Fire-and-forget cache invalidation. Returns immediately so the calling
   * controller can respond to the user; the actual del() loop runs in the
   * background and is bounded by `CACHE_OP_TIMEOUT_MS` per operation.
   */
  async invalidate(baseKey: string, id?: string): Promise<void> {
    // Kick off the work but don't await it — protect the request path.
    void this.runInvalidation(baseKey, id).catch((e) => {
      this.logger.warn(`Background invalidation failed for ${baseKey}: ${e?.message ?? e}`);
    });
  }

  private async runInvalidation(baseKey: string, id?: string): Promise<void> {
    const indexKey = `cache:index:${baseKey}`;

    if (id) {
      const specificKey = `${baseKey}:${id}`;
      await withTimeout(this.cacheManager.del(specificKey), CACHE_OP_TIMEOUT_MS, `del ${specificKey}`);
      this.logger.debug(`Deleted specific key: ${specificKey}`);
    }

    const trackedKeys =
      (await withTimeout(
        this.cacheManager.get<string[]>(indexKey),
        CACHE_OP_TIMEOUT_MS,
        `get ${indexKey}`,
      )) || [];

    if (trackedKeys.length) {
      this.logger.debug(`Clearing ${trackedKeys.length} tracked keys for "${baseKey}".`);
      // Run deletes in parallel — sequential awaits multiplied the latency
      // by the number of tracked keys (the original blocker).
      await Promise.all(
        trackedKeys.map((k) =>
          withTimeout(this.cacheManager.del(k), CACHE_OP_TIMEOUT_MS, `del ${k}`),
        ),
      );
      await withTimeout(this.cacheManager.del(indexKey), CACHE_OP_TIMEOUT_MS, `del ${indexKey}`);
    }
  }
}

@Module({
  providers: [CacheInvalidators],
  exports: [CacheInvalidators],
})
export class CacheInvalidatorsModule {}
