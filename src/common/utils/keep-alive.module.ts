import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from 'src/modules/users/entities/user.entity';
import { KeepAliveService } from './keep-alive.service';
import { KeepAliveController } from './keep-alive.controller';
import { DatabaseService } from 'src/config/database/database.service';
import { ScheduleModule } from '@nestjs/schedule';

@Module({
  imports: [
    HttpModule,
    ConfigModule,
    TypeOrmModule.forFeature([User]),
    ScheduleModule.forRoot(),
  ],
  providers: [KeepAliveService, DatabaseService],
  controllers: [KeepAliveController],
  exports: [KeepAliveService],
})
export class KeepAliveModule {}
