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
        return {
          type: 'postgres',
          host: configService.getOrThrow<string>('PG_HOST'),
          port: configService.getOrThrow<number>('PG_PORT'),
          username: configService.getOrThrow<string>('PG_USERNAME'),
          password: configService.getOrThrow<string>('PG_PASSWORD'),
          database: configService.getOrThrow<string>('PG_DATABASE'),
          db_url: configService.getOrThrow<string>('DATABASE_URL'),
          ssl:
            configService.getOrThrow<string>('PGSSLMODE') === 'require'
              ? { rejectUnauthorized: false }
              : false,
          channelBinding:
            configService.getOrThrow<string>('PGCHANNELBINDING') === 'requires'
              ? 'require'
              : 'none',
          entities: [__dirname + '/../**/*.entity{.ts,.js}'],
          synchronize: shouldSync,
          logging: configService.getOrThrow<boolean>('PG_LOGGING'),
          migrations: [__dirname + '/migrations/**/*{.ts,.js}'],
          autoLoadEntities: true,
          keepConnectionAlive: true,
        };
      },
      inject: [ConfigService],
    }),
  ],

  controllers: [],
  providers: [],
})
export class DatabaseModule {}
