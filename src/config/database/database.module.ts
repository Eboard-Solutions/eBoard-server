import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { dataSourceOptions } from '../../ormconfig';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      ...dataSourceOptions,
      // Set TYPEORM_SYNC=true in .env to auto-sync schema in development.
      // For production, use migrations (npm run migration:generate / migration:run).
      synchronize: process.env.TYPEORM_SYNC === 'true',
      entities: [__dirname + '/../**/*.entity{.ts,.js}'],
      autoLoadEntities: true,
    }),
  ],

  controllers: [],
  providers: [],
})
export class DatabaseModule { }
