import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OverviewController } from './overview.controller';
import { OverviewService } from './overview.service';
import { Meeting } from '../meetings/entities/meeting.entity';
import { MeetingAttendees } from '../meetings/entities/meeting-attendees.entity';
import { TaskEntity } from '../tasks/entities/task.entity';
import { PollEntity } from '../polls/entities/poll.entity';
import { DocumentEntity } from '../documents/entities/document.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Meeting,
      MeetingAttendees,
      TaskEntity,
      PollEntity,
      DocumentEntity,
    ]),
  ],
  controllers: [OverviewController],
  providers: [OverviewService],
  exports: [OverviewService],
})
export class OverviewModule {}