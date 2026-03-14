import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { Agenda, AgendaItem } from './entities';
import { Meeting } from '../meetings/entities/meeting.entity';
import { eAGENDA_STATUS } from 'src/common/enums/meeting.enum';
import {
  CreateAgendaDto,
  UpdateAgendaDto,
  CreateAgendaItemDto,
  UpdateAgendaItemDto,
  ReorderItemsDto,
} from './dto';
import { EmailService } from '../email/email.service';
// import { eMEETING_STATUS } from 'src/common/enums/meeting.enum';

@Injectable()
export class AgendaService {
  constructor(
    @InjectRepository(Agenda)
    private agendaRepo: Repository<Agenda>,
    @InjectRepository(AgendaItem)
    private agendaItemRepo: Repository<AgendaItem>,
    @InjectRepository(Meeting)
    private meetingRepo: Repository<Meeting>,
    private readonly emailService: EmailService,
  ) {}

  // Create new agenda for a meeting
  async createAgenda(
    organisationId: string,
    userId: string,
    createDto: CreateAgendaDto,
  ): Promise<Agenda> {
    const meeting = await this.meetingRepo.findOne({
      where: {
        meetingId: createDto.meetingId,
        organisationId,
      },
    });

    if (!meeting) {
      throw new NotFoundException('Meeting not found');
    }

    // Check if agenda already exists
    const existing = await this.agendaRepo.findOne({
      where: {
        meetingId: createDto.meetingId,
        organisationId,
      },
    });

    if (existing) {
      throw new BadRequestException(
        'Agenda already exists for this meeting. Use update instead.',
      );
    }

    const agenda = this.agendaRepo.create({
      ...createDto,
      organisationId,
      createdBy: userId,
      agendaStatus: eAGENDA_STATUS.DRAFT,
    });

    return await this.agendaRepo.save(agenda);
  }

  // Get agenda by ID
  async findOne(organisationId: string, agendaId: string): Promise<Agenda> {
    const agenda = await this.agendaRepo.findOne({
      where: { agendaId, organisationId },
      relations: ['meeting', 'creator', 'items', 'items.presenter'],
      order: {
        items: { orderIndex: 'ASC' },
      },
    });

    if (!agenda) {
      throw new NotFoundException('Agenda not found');
    }

    return agenda;
  }

  // Get agenda by meeting ID
  async findByMeeting(
    organisationId: string,
    meetingId: string,
  ): Promise<Agenda> {
    const agenda = await this.agendaRepo.findOne({
      where: { meetingId, organisationId },
      relations: ['meeting', 'creator', 'items', 'items.presenter'],
      order: {
        items: { orderIndex: 'ASC' },
      },
    });

    if (!agenda) {
      throw new NotFoundException('Agenda not found for this meeting');
    }

    return agenda;
  }

  // List all agendas for organization
  async findAll(
    organisationId: string,
    page = 1,
    limit = 10,
    agendaStatus?: eAGENDA_STATUS,
  ): Promise<{ data: Agenda[]; meta: any }> {
    const where: FindOptionsWhere<Agenda> = { organisationId };
    if (agendaStatus) {
      where.agendaStatus = agendaStatus;
    }

    const [data, total] = await this.agendaRepo.findAndCount({
      where,
      relations: ['meeting', 'creator'],
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // Update agenda
  async updateAgenda(
    organisationId: string,
    agendaId: string,
    userId: string,
    updateDto: UpdateAgendaDto,
  ): Promise<Agenda> {
    const agenda = await this.findOne(organisationId, agendaId);

    // Cannot edit published agendas
    if (agenda.agendaStatus === eAGENDA_STATUS.PUBLISHED) {
      throw new ForbiddenException(
        'Cannot edit published agenda. Create a new version instead.',
      );
    }

    Object.assign(agenda, updateDto);
    return await this.agendaRepo.save(agenda);
  }

  // Delete agenda
  async deleteAgenda(
    organisationId: string,
    agendaId: string,
    userId: string,
  ): Promise<void> {
    const agenda = await this.findOne(organisationId, agendaId);

    // Only creator or admin can delete
    if (agenda.createdBy !== userId) {
      throw new ForbiddenException('Only the creator can delete this agenda');
    }

    // Cannot delete published or completed agendas
    if (
      [eAGENDA_STATUS.PUBLISHED, eAGENDA_STATUS.COMPLETED].includes(
        agenda.agendaStatus,
      )
    ) {
      throw new ForbiddenException(
        'Cannot delete published or completed agendas',
      );
    }

    await this.agendaRepo.delete(agendaId);
  }

  // Publish agenda (make it available to attendees)
  async publishAgenda(
    organisationId: string,
    agendaId: string,
    userId: string,
  ): Promise<Agenda> {
    const agenda = await this.findOne(organisationId, agendaId);

    if (agenda.agendaStatus !== eAGENDA_STATUS.DRAFT) {
      throw new BadRequestException('Only draft agendas can be published');
    }

    agenda.agendaStatus = eAGENDA_STATUS.PUBLISHED;
    agenda.publishedAt = new Date();
    agenda.publishedBy = userId;

    // TODO: Send notifications to attendees
    const meeting = await this.meetingRepo.findOne({
      where: { meetingId: agenda.meetingId },
      relations: ['attendees', 'attendees.user'],
    });

    if (meeting?.attendees?.length) {
      await this.emailService
        .sendAgendaPublished(
          meeting.attendees.map((a) => ({
            email: a.user.email,
            name: a.user.firstName,
          })),
          {
            meetingTitle: meeting.title,
            date: new Date(meeting.startTime).toLocaleDateString(),
            agendaItems: agenda.items.map((i) => i.title),
            agendaId: agenda.agendaId,
          },
        )
        .catch((err) =>
          console.error('Failed to send agenda published email:', err),
        );
    }

    return await this.agendaRepo.save(agenda);
  }

  // Add agenda item
  async addItem(
    organisationId: string,
    agendaId: string,
    userId: string,
    createItemDto: CreateAgendaItemDto,
  ): Promise<AgendaItem> {
    const agenda = await this.findOne(organisationId, agendaId);

    // Cannot edit published agendas
    if (agenda.agendaStatus === eAGENDA_STATUS.PUBLISHED) {
      throw new ForbiddenException('Cannot add items to published agenda');
    }

    const item = this.agendaItemRepo.create({
      ...createItemDto,
      agendaId,
    });

    return await this.agendaItemRepo.save(item);
  }

  // Update agenda item
  async updateItem(
    organisationId: string,
    agendaId: string,
    itemId: string,
    userId: string,
    updateItemDto: UpdateAgendaItemDto,
  ): Promise<AgendaItem> {
    const agenda = await this.findOne(organisationId, agendaId);

    if (agenda.agendaStatus === eAGENDA_STATUS.PUBLISHED) {
      throw new ForbiddenException('Cannot edit items in published agenda');
    }

    const item = await this.agendaItemRepo.findOne({
      where: { itemId, agendaId },
    });

    if (!item) {
      throw new NotFoundException('Agenda item not found');
    }

    Object.assign(item, updateItemDto);
    return await this.agendaItemRepo.save(item);
  }

  // Delete agenda item
  async deleteItem(
    organisationId: string,
    agendaId: string,
    itemId: string,
    // userId: string,
  ): Promise<void> {
    const agenda = await this.findOne(organisationId, agendaId);

    if (agenda.agendaStatus === eAGENDA_STATUS.PUBLISHED) {
      throw new ForbiddenException('Cannot delete items from published agenda');
    }

    const result = await this.agendaItemRepo.delete({ itemId, agendaId });

    if (result.affected === 0) {
      throw new NotFoundException('Agenda item not found');
    }
  }

  // Reorder agenda items
  async reorderItems(
    organisationId: string,
    agendaId: string,
    userId: string,
    reorderDto: ReorderItemsDto,
  ): Promise<void> {
    const agenda = await this.findOne(organisationId, agendaId);

    if (agenda.agendaStatus === eAGENDA_STATUS.PUBLISHED) {
      throw new ForbiddenException('Cannot reorder items in published agenda');
    }

    // Update all items
    const promises = reorderDto.items.map((item) =>
      this.agendaItemRepo.update(
        { itemId: item.itemId, agendaId },
        { orderIndex: item.orderIndex },
      ),
    );

    await Promise.all(promises);
  }

  // Start agenda item (during meeting)
  async startItem(
    organisationId: string,
    agendaId: string,
    itemId: string,
  ): Promise<AgendaItem> {
    const agenda = await this.findOne(organisationId, agendaId);

    if (agenda.agendaStatus !== eAGENDA_STATUS.IN_PROGRESS) {
      throw new BadRequestException(
        'Meeting must be in progress to start agenda items',
      );
    }

    const item = await this.agendaItemRepo.findOne({
      where: { itemId, agendaId },
    });

    if (!item) {
      throw new NotFoundException('Agenda item not found');
    }

    item.startedAt = new Date();
    return await this.agendaItemRepo.save(item);
  }

  // Complete agenda item (during meeting)
  async completeItem(
    organisationId: string,
    agendaId: string,
    itemId: string,
  ): Promise<AgendaItem> {
    const item = await this.agendaItemRepo.findOne({
      where: { itemId, agendaId },
    });

    if (!item) {
      throw new NotFoundException('Agenda item not found');
    }

    if (!item.startedAt) {
      throw new BadRequestException('Item must be started before completing');
    }

    item.completedAt = new Date();
    return await this.agendaItemRepo.save(item);
  }

  // Get agenda statistics
  async getAgendaStats(
    organisationId: string,
    agendaId: string,
  ): Promise<{
    totalItems: number;
    totalDuration: number;
    completedItems: number;
    inProgressItems: number;
    pendingItems: number;
  }> {
    const agenda = await this.findOne(organisationId, agendaId);

    const totalItems = agenda.items.length;
    const totalDuration = agenda.items.reduce(
      (sum, item) => sum + (item.duration || 0),
      0,
    );
    const completedItems = agenda.items.filter(
      (item) => item.completedAt,
    ).length;
    const inProgressItems = agenda.items.filter(
      (item) => item.startedAt && !item.completedAt,
    ).length;
    const pendingItems = agenda.items.filter((item) => !item.startedAt).length;

    return {
      totalItems,
      totalDuration,
      completedItems,
      inProgressItems,
      pendingItems,
    };
  }
}
