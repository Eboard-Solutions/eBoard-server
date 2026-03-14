import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => {
        const shouldSync =
          configService.getOrThrow<string>('PG_SYNCHRONIZE') === 'false';

        const isSsl =
          configService.getOrThrow<string>('PGSSLMODE') === 'require';

        return {
          type: 'postgres',
          host:     configService.getOrThrow<string>('PG_HOST'),
          port:     configService.getOrThrow<number>('PG_PORT'),
          username: configService.getOrThrow<string>('PG_USERNAME'),
          password: configService.getOrThrow<string>('PG_PASSWORD'),
          database: configService.getOrThrow<string>('PG_DATABASE'),
          ssl: isSsl ? { rejectUnauthorized: false } : false,
          channelBinding:
            configService.getOrThrow<string>('PGCHANNELBINDING') === 'requires'
              ? 'require'
              : 'none',
          entities:          [__dirname + '/../**/*.entity{.ts,.js}'],
          synchronize:       shouldSync,
          logging:           configService.getOrThrow<boolean>('PG_LOGGING'),
          migrations:        [__dirname + '/migrations/**/*{.ts,.js}'],
          autoLoadEntities:  true,

          // Keeps the TypeORM connection object alive across requests.
          // Without this, NestJS recreates the connection on every module
          // reload (hot reload in dev), causing connection churn.
          keepConnectionAlive: true,

          // Retry connecting on startup (handles cold-start DB delays)
          retryAttempts: 10,
          retryDelay:    2000,

          // pg (node-postgres) pool configuration.
          // These settings prevent "Connection terminated unexpectedly" errors
          // that occur when Neon/Supabase serverless Postgres idles out a
          // connection that TypeORM's pool still thinks is alive.
          extra: {
            // Pool size
            max: 10,
            min: 1,

            // ── KEY FIX 1: TCP keepalive ─────────────────────────────────
            // Sends a keepalive probe every 10 seconds on idle connections.
            // This prevents the OS / load balancer / Neon from silently
            // dropping idle TCP connections, which causes the 500 errors.
            keepAlive: true,
            keepAliveInitialDelayMillis: 10000,

            // ── KEY FIX 2: Idle timeout ───────────────────────────────────
            // Destroy connections that have been idle for 20s in the pool.
            // Neon closes connections after ~300s idle; we destroy them first
            // so the pool never hands out a dead connection.
            idleTimeoutMillis: 20000,

            // ── KEY FIX 3: Connection timeout ────────────────────────────
            // How long to wait when acquiring a connection from the pool.
            connectionTimeoutMillis: 15000,

            // ── KEY FIX 4: Statement timeout ─────────────────────────────
            // Prevents runaway queries from holding connections forever.
            statement_timeout: 30000,

            // ── KEY FIX 5: Application name ──────────────────────────────
            // Makes it easy to identify this app in Postgres logs.
            application_name: 'eboard-api',
          },
        };
      },
      inject: [ConfigService],
    }),
  ],

  controllers: [],
  providers:   [],
})
export class DatabaseModule {}