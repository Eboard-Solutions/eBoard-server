import { Module } from '@nestjs/common';
import { PollService } from './poll.service';
import { PollController } from './poll.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PollEntity } from './entities/poll.entity';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports:[
    TypeOrmModule.forFeature([PollEntity]),
    AuthModule
  ],
  controllers: [PollController],
  providers: [PollService],
})
export class PollModule {}
