import { Injectable } from '@nestjs/common';
import { CreateCalenderDto } from './dto/create-calender.dto';
import { UpdateCalenderDto } from './dto/update-calender.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Meeting } from '../meetings/entities';
import { Repository } from 'typeorm';
import { TaskEntity } from '../tasks/entities/task.entity';
import { Agenda } from '../agenda/entities';

@Injectable()
export class CalenderService {
  constructor(
    @InjectRepository(Meeting) private meetingRepo: Repository<Meeting>,
    @InjectRepository(TaskEntity) private taskRepo: Repository<TaskEntity>,
    @InjectRepository(Agenda) private agendaRepo: Repository<Agenda>
  ) { }

  async getOrganisationEvents(orgId: string) {
    const meetings = await this.meetingRepo.find({ where: { organisationId: orgId } });
    const tasks = await this.taskRepo.find({ where: { organisationId: orgId } });
    const agendas = await this.agendaRepo.find({ where: { organisationId: orgId } })

    const calendarEvents = [
      ...meetings.map(m => ({
        id: m.meetingId,
        title: m.title,
        start: new Date(`${m.scheduledDate.toISOString().split('T')[0]}T${m.startTime}`),
        end: new Date(`${m.scheduledDate.toISOString().split('T')[0]}T${m.endTime}`),
        type: 'meeting',
        location: m.location,
        url: `/meetings/${m.meetingId}`
      })),
      ...tasks.map(t => ({
        id: t.id,
        title: `Task: ${t.title}`,
        start: t.dueDate,
        end: t.dueDate,
        type: 'task',
        url: `/tasks/${t.id}`
      })),
      ...agendas.map(a => ({
        id: a.agendaId,
        title: `Agenda: ${a.title}`,
        start: a.createdAt.toISOString(),
        end: a.updatedAt.toISOString(),
        type: `agendaItem`,
        url: `/agendas`,
      }))
    ];

    return calendarEvents;


  }
}
