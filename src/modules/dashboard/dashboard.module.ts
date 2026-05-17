import { Module } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { DashboardController } from './dashboard.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AnnouncementEntity } from '../announcements/entities/announcement.entity';
import { DocumentEntity } from '../documents/entities/document.entity';
import { Meeting } from '../meetings/entities';
import { MeetingAttendees } from '../meetings/entities';
import { PollEntity } from '../polls/entities/poll.entity';
import { TaskEntity } from '../tasks/entities/task.entity';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AnnouncementEntity,
      DocumentEntity,
      Meeting,
      MeetingAttendees,
      PollEntity,
      TaskEntity,
    ]),
    AuthModule,
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}