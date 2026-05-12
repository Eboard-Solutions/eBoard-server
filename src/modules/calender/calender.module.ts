import { Module } from '@nestjs/common';
import { CalenderService } from './calender.service';
import { CalenderController } from './calender.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TaskEntity } from '../tasks/entities/task.entity'
import { Meeting } from '../meetings/entities/meeting.entity';
import { Agenda } from '../agenda/entities';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Meeting, TaskEntity, Agenda])
  ],
  controllers: [CalenderController],
  providers: [CalenderService],
})
export class CalenderModule { }
