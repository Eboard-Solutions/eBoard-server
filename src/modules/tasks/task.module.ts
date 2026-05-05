import { Module } from '@nestjs/common';
import { TaskService } from './task.service';
import { TaskController } from './task.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TaskEntity } from './entities/task.entity';
import { AuthModule } from '../auth/auth.module';
import { CacheInvalidatorsModule } from 'src/common/helper/cache/cacheInvalidator.helper';

@Module({
  imports: [TypeOrmModule.forFeature([TaskEntity]), AuthModule, CacheInvalidatorsModule],
  controllers: [TaskController],
  providers: [TaskService],
})
export class TaskModule {}
