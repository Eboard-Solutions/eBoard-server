import { Module } from '@nestjs/common';
import { PollService } from './poll.service';
import { PollController } from './poll.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PollEntity } from './entities/poll.entity';
import { AuthModule } from '../auth/auth.module';
import { CacheInvalidatorsModule } from 'src/common/helper/cache/cacheInvalidator.helper';

@Module({
  imports: [TypeOrmModule.forFeature([PollEntity]), AuthModule, CacheInvalidatorsModule],
  controllers: [PollController],
  providers: [PollService],
})
export class PollModule {}
