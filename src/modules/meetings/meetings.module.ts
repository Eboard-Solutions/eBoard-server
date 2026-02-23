import { Module } from '@nestjs/common';
import { MeetingsService } from './meetings.service';
import { MeetingsController } from './meetings.controller';
import { MeetingStateMachineService } from './meeting-state-machine.service';
import { MeetingsGateway } from './meetings.gateway';

@Module({
  controllers: [MeetingsController],
  providers: [MeetingsService, MeetingStateMachineService, MeetingsGateway],
  exports: [MeetingsService],
})
export class MeetingsModule {}
