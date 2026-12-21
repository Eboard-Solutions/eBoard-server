import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OverviewController } from './overview.controller';
import { OverviewService } from './overview.service';
import { Meeting } from '../meetings/entities/meeting.entity';
import { MeetingAttendees } from '../meetings/entities/meeting-attendees.entity';
import { TaskEntity } from '../tasks/entities/task.entity';
import { PollEntity } from '../polls/entities/poll.entity';
import { DocumentEntity } from '../documents/entities/document.entity';
import { AnnouncementEntity } from '../announcements/entities/announcement.entity';
import { User } from '../users/entities/user.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Meeting,
      MeetingAttendees,
      TaskEntity,
      PollEntity,
      DocumentEntity,
      AnnouncementEntity,
      User,
    ]),
  ],
  controllers: [OverviewController],
  providers: [OverviewService],
})
export class OverviewModule {}
