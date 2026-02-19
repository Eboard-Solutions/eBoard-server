import { Module } from '@nestjs/common';
import { MeetingsService } from './meetings.service';
import { MeetingsController } from './meetings.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Organisation } from '../organisations/entities/organisation.entity';
import { User } from '../users/entities/user.entity';
import { MeetingAttendees, Meeting } from './entities/index';
import { MeetingAttendeeService } from './meetingAttendee.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Meeting, Organisation, MeetingAttendees, User]),
  ],
  controllers: [MeetingsController],
  providers: [MeetingsService, MeetingAttendeeService],
  exports: [MeetingsService],
})
export class MeetingsModule {}
