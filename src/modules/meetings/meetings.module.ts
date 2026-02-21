import { Module } from '@nestjs/common';
import { MeetingsService } from './meetings.service';
import { MeetingsController } from './meetings.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Organisation } from '../organisations/entities/organisation.entity';
import { User } from '../users/entities/user.entity';
import {
  MeetingAttendees,
  Meeting,
  MeetingParticipant,
  MeetingRecording,
  MeetingReminder,
  MeetingSession,
} from './entities/index';
import { MeetingAttendeeService } from './meetingAttendee.service';
import { MeetingMinutes } from '../minutes/entities';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Meeting,
      Organisation,
      MeetingAttendees,
      User,
      MeetingMinutes,
      MeetingParticipant,
      MeetingRecording,
      MeetingReminder,
      MeetingSession,
    ]),
  ],
  controllers: [MeetingsController],
  providers: [MeetingsService, MeetingAttendeeService],
  exports: [MeetingsService],
})
export class MeetingsModule {}
