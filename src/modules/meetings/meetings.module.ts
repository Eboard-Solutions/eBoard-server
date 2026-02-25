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
  MeetingTranscript,
} from './entities/index';
import { MeetingAttendeeService } from './meetingAttendee.service';
import { MeetingMinutes } from '../minutes/entities';
import { AuthModule } from '../auth/auth.module';
import { StorageService } from 'src/storage/storage.service';
import {
  ReminderService,
  CheckInService,
  MeetingSessionService,
  RecordingService,
} from './index';
import { MeetingRtcGateway } from './gateway/meeting-rtc.gateway';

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
      MeetingTranscript,
    ]),
    AuthModule,
  ],
  controllers: [MeetingsController],
  providers: [
    MeetingsService,
    MeetingAttendeeService,
    MeetingSessionService,
    CheckInService,
    ReminderService,
    MeetingRtcGateway,
    StorageService,
    RecordingService,
  ],
  exports: [MeetingsService, MeetingSessionService],
})
export class MeetingsModule {}
