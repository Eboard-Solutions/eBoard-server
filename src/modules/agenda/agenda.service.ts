import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  HttpStatus,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, FindOptionsWhere, Repository } from 'typeorm';
import { Agenda, AgendaItem } from './entities';
import { Meeting } from '../meetings/entities/meeting.entity';
import { eAGENDA_STATUS } from 'src/common/enums/meeting.enum';
import {
  CreateAgendaDto,
  UpdateAgendaDto,
  CreateAgendaItemDto,
  UpdateAgendaItemDto,
  ReorderItemsDto,
  AgendaResponseDto,
  AgendaListResponseDto,
} from './dto';
import { EmailService } from '../email/email.service';
import { ResponseObject } from '../../common/api-response.model';
import { RequestWithUser } from '../auth/decorators/get-user.decorator';
import { NotificationCategory } from '../../common/enums/notification-category.enum';
import { NotificationPriority } from '../../common/enums/notification-priority.enum';
import { NotificationsService } from '../notifications/notifications.service';
import { plainToInstance } from 'class-transformer';
import { CacheInvalidators } from 'src/common/helper/cache/cacheInvalidator.helper';
import { CacheKeys } from 'src/common/helper/cache/chacheKeys.helper';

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
    private readonly notificationsService: NotificationsService,
    private cacheInvalidator: CacheInvalidators
  ) { }

  // Create new agenda for a meeting
  async createAgenda(
    organisationId: string,
    userId: string,
    createDto: CreateAgendaDto,
  ): Promise<ResponseObject<Agenda>> {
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

    await this.cacheInvalidator.invalidate(CacheKeys.agendas)

    return new ResponseObject({
      statusCode: HttpStatus.CREATED,
      message: 'Success',
      data: await this.agendaRepo.save(agenda),
    });
  }

  // Get agenda by ID
  async findOne(organisationId: string, agendaId: string): Promise<AgendaResponseDto> {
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

    return plainToInstance(AgendaResponseDto, agenda, {
      excludeExtraneousValues: true,
    });
  }

  // Get agenda entity by ID (for write operations)
  private async findOneEntity(
    organisationId: string,
    agendaId: string,
  ): Promise<Agenda> {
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
  ): Promise<ResponseObject<AgendaResponseDto>> {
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

    const agendaDto = plainToInstance(AgendaResponseDto, agenda, {
      excludeExtraneousValues: true,
    });

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Success',
      data: agendaDto,
    });
  }

  // List all agendas for organization
  async findAll(
    user: RequestWithUser,
    query: string = '',
    agendaStatus?: eAGENDA_STATUS,
    page: number = 1,
    limit: number = 10,
  ) {
    const skip = (page - 1) * limit;

    const queryBuilder = this.agendaRepo.createQueryBuilder('agenda');

    // Relations
    queryBuilder
      .leftJoinAndSelect('agenda.meeting', 'meeting')
      .leftJoinAndSelect('agenda.creator', 'creator');

    // Organisation Filter
    if (user.organisationId) {
      queryBuilder.where('agenda.organisationId = :organisationId', {
        organisationId: user.organisationId,
      });
    }

    // Search Filter
    if (query) {
      const searchFilter = new Brackets((qb) => {
        qb.where('agenda.title ILIKE :query', {
          query: `%${query}%`,
        }).orWhere('agenda.description ILIKE :query', { query: `%${query}%` });
      });
      user.organisationId
        ? queryBuilder.andWhere(searchFilter)
        : queryBuilder.where(searchFilter);
    }

    // Status Filter
    if (agendaStatus) {
      queryBuilder.andWhere('agenda.agendaStatus = :agendaStatus', {
        agendaStatus,
      });
    }

    // Ordering and Pagination
    queryBuilder.orderBy('agenda.createdAt', 'DESC').take(limit).skip(skip);

    const [agendas, total] = await queryBuilder.getManyAndCount();
    const totalPages = Math.ceil(total / limit);


    const agendaDtos = plainToInstance(AgendaListResponseDto, agendas, {
      excludeExtraneousValues: true,
    })

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Agendas retrieved successfully',
      data: agendaDtos,
      pageInfo: {
        totalRecords: total,
        totalPages: totalPages,
        currentPage: page,
        isLast: page >= totalPages,
      },
    });
  }

  // Update agenda
  async updateAgenda(
    organisationId: string,
    agendaId: string,
    userId: string,
    updateDto: UpdateAgendaDto,
  ): Promise<ResponseObject<Agenda>> {
    const agenda = await this.findOneEntity(organisationId, agendaId);

    // Cannot edit published agendas
    if (agenda.agendaStatus === eAGENDA_STATUS.PUBLISHED) {
      throw new ForbiddenException(
        'Cannot edit published agenda. Create a new version instead.',
      );
    }

    await this.cacheInvalidator.invalidate(CacheKeys.agendas)
    await this.cacheInvalidator.invalidate(CacheKeys.agendaByMeeting(agendaId))
    await this.cacheInvalidator.invalidate(CacheKeys.agenda(agendaId))

    Object.assign(agenda, updateDto);
    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Success',
      data: await this.agendaRepo.save(agenda),
    });
  }

  // Delete agenda
  async deleteAgenda(
    organisationId: string,
    agendaId: string,
    userId: string,
  ): Promise<ResponseObject<void>> {
    const agenda = await this.findOneEntity(organisationId, agendaId);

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

    await this.cacheInvalidator.invalidate(CacheKeys.agendas)
    await this.cacheInvalidator.invalidate(CacheKeys.agendaByMeeting(agendaId))
    await this.cacheInvalidator.invalidate(CacheKeys.agenda(agendaId))

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Success',
    });
  }

  // Publish agenda (make it available to attendees)
  async publishAgenda(
    user: RequestWithUser,
    agendaId: string,
  ): Promise<ResponseObject<Agenda>> {
    const agenda = await this.findOneEntity(user.organisationId, agendaId);

    if (agenda.agendaStatus !== eAGENDA_STATUS.DRAFT) {
      throw new BadRequestException('Only draft agendas can be published');
    }

    agenda.agendaStatus = eAGENDA_STATUS.PUBLISHED;
    agenda.publishedAt = new Date();
    agenda.publishedBy = user.userId;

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

      for (const attendee of meeting.attendees) {
        await this.notificationsService.create(user, {
          title: 'Meeting Agenda Published',
          message: `The agenda for the meeting "${meeting.title}" has been published.`,
          category: NotificationCategory.SYSTEM,
          priority: NotificationPriority.NORMAL,
          recipientId: attendee.userId,
          senderId: user.userId,
          senderName: user.email,
          type: 'AGENDA_PUBLISHED',
          content: agenda.title,
          isRead: false,
          targetRoute: `/meetings/${meeting.meetingId}/agenda`,
        });
      }
    }

    await this.cacheInvalidator.invalidate(CacheKeys.agendas)

    return new ResponseObject({
      statusCode: HttpStatus.CREATED,
      message: 'Success',
      data: await this.agendaRepo.save(agenda),
    });
  }

  // Add agenda item
  async addItem(
    organisationId: string,
    agendaId: string,
    userId: string,
    createItemDto: CreateAgendaItemDto,
  ): Promise<ResponseObject<AgendaItem>> {
    const agenda = await this.findOne(organisationId, agendaId);

    // Cannot edit published agendas
    if (agenda.agendaStatus === eAGENDA_STATUS.PUBLISHED) {
      throw new ForbiddenException('Cannot add items to published agenda');
    }

    const item = this.agendaItemRepo.create({
      ...createItemDto,
      agendaId,
    });

    await this.cacheInvalidator.invalidate(CacheKeys.agendas)
    await this.cacheInvalidator.invalidate(CacheKeys.agendaByMeeting(agendaId))
    await this.cacheInvalidator.invalidate(CacheKeys.agenda(agendaId))

    return new ResponseObject({
      statusCode: HttpStatus.CREATED,
      message: 'Success',
      data: await this.agendaItemRepo.save(item),
    });
  }

  // Update agenda item
  async updateItem(
    organisationId: string,
    agendaId: string,
    itemId: string,
    userId: string,
    updateItemDto: UpdateAgendaItemDto,
  ): Promise<ResponseObject<AgendaItem>> {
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

    await this.cacheInvalidator.invalidate(CacheKeys.agendas)
    await this.cacheInvalidator.invalidate(CacheKeys.agendaByMeeting(agendaId))
    await this.cacheInvalidator.invalidate(CacheKeys.agenda(agendaId))


    Object.assign(item, updateItemDto);
    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Success',
      data: await this.agendaItemRepo.save(item),
    });
  }

  // Delete agenda item
  async deleteItem(
    organisationId: string,
    agendaId: string,
    itemId: string,
    // userId: string,
  ): Promise<ResponseObject<void>> {
    const agenda = await this.findOne(organisationId, agendaId);

    if (agenda.agendaStatus === eAGENDA_STATUS.PUBLISHED) {
      throw new ForbiddenException('Cannot delete items from published agenda');
    }

    const result = await this.agendaItemRepo.delete({ itemId, agendaId });

    if (result.affected === 0) {
      throw new NotFoundException('Agenda item not found');
    }

    await this.cacheInvalidator.invalidate(CacheKeys.agendas)
    await this.cacheInvalidator.invalidate(CacheKeys.agendaByMeeting(agendaId))
    await this.cacheInvalidator.invalidate(CacheKeys.agenda(agendaId))

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Success',
    });
  }

  // Reorder agenda items
  async reorderItems(
    organisationId: string,
    agendaId: string,
    userId: string,
    reorderDto: ReorderItemsDto,
  ): Promise<ResponseObject<void>> {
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

    await this.cacheInvalidator.invalidate(CacheKeys.agendas)
    await this.cacheInvalidator.invalidate(CacheKeys.agendaByMeeting(agendaId))
    await this.cacheInvalidator.invalidate(CacheKeys.agenda(agendaId))
    
    await Promise.all(promises);
    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Success',
    });
  }

  // Start agenda item (during meeting)
  async startItem(
    organisationId: string,
    agendaId: string,
    itemId: string,
  ): Promise<ResponseObject<AgendaItem>> {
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

    await this.cacheInvalidator.invalidate(CacheKeys.agendas)
    await this.cacheInvalidator.invalidate(CacheKeys.agendaByMeeting(agendaId))
    await this.cacheInvalidator.invalidate(CacheKeys.agenda(agendaId))
    
    return new ResponseObject({
      statusCode: HttpStatus.CREATED,
      message: 'Success',
      data: await this.agendaItemRepo.save(item),
    });
  }

  // Complete agenda item (during meeting)
  async completeItem(
    organisationId: string,
    agendaId: string,
    itemId: string,
  ): Promise<ResponseObject<AgendaItem>> {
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


    await this.cacheInvalidator.invalidate(CacheKeys.agendas)
    await this.cacheInvalidator.invalidate(CacheKeys.agendaByMeeting(agendaId))
    await this.cacheInvalidator.invalidate(CacheKeys.agenda(agendaId))
    
    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Success',
      data: await this.agendaItemRepo.save(item),
    });
  }

  // Get agenda statistics
  async getAgendaStats(
    organisationId: string,
    agendaId: string,
  ): Promise<
    ResponseObject<{
      totalItems: number;
      totalDuration: number;
      completedItems: number;
      inProgressItems: number;
      pendingItems: number;
    }>
  > {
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

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Success',
      data: {
        totalItems,
        totalDuration,
        completedItems,
        inProgressItems,
        pendingItems,
      },
    });
  }
}
