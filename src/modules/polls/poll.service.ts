import {
  BadRequestException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreatePollDto } from './dto/create-poll.dto';
import { UpdatePollDto } from './dto/update-poll.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository, In } from 'typeorm';
import { PollEntity } from './entities/poll.entity';
import { PollStatus } from '../../common/enums/poll-status.enum';
import { randomUUID } from 'crypto';
import { VoteDto } from './dto/vote.dto';
import { RequestWithUser } from '../auth/decorators/get-user.decorator';
import { ResponseObject } from '../../common/api-response.model';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationCategory } from '../../common/enums/notification-category.enum';
import { NotificationPriority } from '../../common/enums/notification-priority.enum';
import { CacheInvalidators } from 'src/common/helper/cache/cacheInvalidator.helper';
import { CacheKeys } from 'src/common/helper/cache/chacheKeys.helper';

@Injectable()
export class PollService {
  constructor(
    @InjectRepository(PollEntity)
    private readonly pollRepository: Repository<PollEntity>,
    private readonly notificationsService: NotificationsService,
    private cacheInvalidator: CacheInvalidators
  ) {}

  async findAll(
    user: RequestWithUser,
    query: string = '',
    status: string = 'All',
    page: number = 1,
  ) {
    const limit = 10;
    const skip = (page - 1) * limit;

    const queryBuilder = this.pollRepository.createQueryBuilder('poll');

    if (user.organisationId) {
      queryBuilder.where('poll.organisationId = :organisationId', {
        organisationId: user.organisationId,
      });
    }

    if (query) {
      const searchFilter = new Brackets((qb) => {
        qb.where('poll.question LIKE :query', { query: `%${query}%` }).orWhere(
          'poll.description LIKE :query',
          { query: `%${query}%` },
        );
      });
      user.organisationId
        ? queryBuilder.andWhere(searchFilter)
        : queryBuilder.where(searchFilter);
    }

    if (status && status !== 'All') {
      queryBuilder.andWhere('poll.status = :status', {
        status: status.toUpperCase(),
      });
    }

    queryBuilder.orderBy('poll.createdAt', 'DESC').take(limit).skip(skip);

    const [polls, total] = await queryBuilder.getManyAndCount();
    const totalPages = Math.ceil(total / limit);

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Polls retrieved successfully',
      data: polls,
      pageInfo: {
        totalRecords: total,
        totalPages: totalPages,
        currentPage: page,
        isLast: page >= totalPages,
      },
    });
  }

  async create(user: RequestWithUser, dto: CreatePollDto) {
    const poll = this.pollRepository.create({
      ...dto,
      organisationId: user.organisationId,
      createdBy: user.userId,
      options: dto.options.map((opt) => ({
        id: opt.id || randomUUID(),
        text: opt.text,
        votes: opt.votes || 0,
        voterIds: opt.voterIds || [],
      })),
    });

    const saved = await this.pollRepository.save(poll);

    if (saved.status === PollStatus.ACTIVE) {
      await this.notificationsService.create(user, {
        title: 'New Poll Created',
        message: `A new poll has been started: ${saved.question}`,
        category: NotificationCategory.SYSTEM,
        priority: NotificationPriority.NORMAL,
        recipientId: 'ALL',
        senderId: user.userId,
        senderName: 'System',
        type: 'POLL_CREATED',
        content: saved.question,
        isRead: false,
        targetRoute: `/polls/${saved.id}`,
      });
    }

    await this.cacheInvalidator.invalidate(CacheKeys.pollBaseKey)

    return new ResponseObject({
      statusCode: HttpStatus.CREATED,
      message: 'Poll created successfully',
      data: saved,
    });
  }

  async findOne(user: RequestWithUser, id: string) {
    const findOptions: any = { where: { id } };
    if (user.organisationId) {
      findOptions.where.organisationId = user.organisationId;
    }

    const poll = await this.pollRepository.findOne(findOptions);

    if (!poll) {
      throw new NotFoundException(`Poll with ID ${id} not found`);
    }

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Poll retrieved successfully',
      data: poll,
    });
  }

  async update(
    user: RequestWithUser,
    id: string,
    updatePollDto: UpdatePollDto,
  ) {
    const findOptions: any = { where: { id } };
    if (user.organisationId) {
      findOptions.where.organisationId = user.organisationId;
    }

    // Same `select: false` trap as TaskService.update organisationId,
    // createdBy, version are hidden, so a plain findOne()+preload()+save()
    // writes nulls into NOT NULL columns and the request 500s. Hydrate
    // explicitly via query builder, then merge + save.
    const existing = await this.pollRepository
      .createQueryBuilder('p')
      .addSelect(['p.organisationId', 'p.createdBy', 'p.version'])
      .where('p.id = :id', { id })
      .andWhere(user.organisationId ? 'p.organisationId = :orgId' : '1=1', {
        orgId: user.organisationId,
      })
      .getOne();
    if (!existing) {
      throw new NotFoundException(`Poll with ID ${id} not found`);
    }

    if (existing.status === PollStatus.CLOSED) {
      throw new BadRequestException('Cannot modify a closed poll');
    }

    if (
      existing.status === PollStatus.ACTIVE &&
      updatePollDto.options
    ) {
      throw new BadRequestException(
        'Cannot modify options on an active poll — close it first',
      );
    }

    const previousStatus = existing.status;
    Object.assign(existing, updatePollDto);

    if (updatePollDto.status === PollStatus.CLOSED) {
      existing.closedAt = Date.now();
      existing.closedBy = user.userId;
    }

    const saved = await this.pollRepository.save(existing);

    if (
      previousStatus !== PollStatus.ACTIVE &&
      saved.status === PollStatus.ACTIVE
    ) {
      await this.notificationsService.create(user, {
        title: 'Poll Now Active',
        message: `The poll "${saved.question}" is now open for voting.`,
        category: NotificationCategory.SYSTEM,
        priority: NotificationPriority.NORMAL,
        recipientId: 'ALL',
        senderId: user.userId,
        senderName: 'System',
        type: 'POLL_ACTIVE',
        content: saved.question,
        isRead: false,
        targetRoute: `/polls/${saved.id}`,
      });
    }

    await this.cacheInvalidator.invalidate(CacheKeys.pollBaseKey)

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Poll updated successfully',
      data: saved,
    });
  }

  async remove(user: RequestWithUser, id: string) {
    const response = await this.findOne(user, id);
    if (response.data!.status === PollStatus.CLOSED) {
      throw new BadRequestException(
        'Cannot delete a closed poll — it is part of the governance record',
      );
    }
    const deleted = await this.pollRepository.remove(response.data!);

    await this.cacheInvalidator.invalidate(CacheKeys.pollBaseKey)

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Poll deleted successfully',
      data: deleted,
    });
  }

  async removeMany(user: RequestWithUser, ids: string[]) {
    if (!ids || ids.length === 0) {
      throw new BadRequestException('No IDs provided for deletion');
    }

    const findOptions: any = { where: { id: In(ids) } };
    if (user.organisationId) {
      findOptions.where.organisationId = user.organisationId;
    }

    const pollsToRemove = await this.pollRepository.find(findOptions);

    if (pollsToRemove.length === 0) {
      throw new NotFoundException('No polls found with the provided IDs');
    }

    const closedPolls = pollsToRemove.filter(
      (p) => p.status === PollStatus.CLOSED,
    );
    if (closedPolls.length > 0) {
      throw new BadRequestException(
        `Cannot delete ${closedPolls.length} closed poll(s) — they are part of the governance record`,
      );
    }

    const deletedItems = await this.pollRepository.remove(pollsToRemove);

    await this.cacheInvalidator.invalidate(CacheKeys.pollBaseKey)

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: `${deletedItems.length} polls deleted successfully`,
      data: deletedItems,
    });
  }

  async castVote(user: RequestWithUser, voteDto: VoteDto) {
    // Hydrate every column we need to save back `organisationId`, `createdBy`
    // and `version` are `select:false`, so a plain findOne()+save() would
    // re-write them as NULL and either FK-fail or silently corrupt the row.
    // This is the same trap the update() method already documents.
    const poll = await this.pollRepository
      .createQueryBuilder('p')
      .addSelect(['p.organisationId', 'p.createdBy', 'p.version'])
      .where('p.id = :id', { id: voteDto.pollId })
      .andWhere(user.organisationId ? 'p.organisationId = :orgId' : '1=1', {
        orgId: user.organisationId,
      })
      .getOne();

    if (!poll) {
      throw new NotFoundException(`Poll with ID ${voteDto.pollId} not found`);
    }

    if (poll.status !== PollStatus.ACTIVE) {
      throw new BadRequestException('Voting is only allowed on active polls');
    }

    if (poll.expiresAt && Number(poll.expiresAt) < Date.now()) {
      throw new BadRequestException('This poll has expired');
    }

    const targetOption = poll.options.find(
      (opt) => opt.id === voteDto.optionId,
    );
    if (!targetOption) {
      throw new NotFoundException('Target option not found');
    }

    if (poll.multipleChoice) {
      const alreadyVotedForOption = (targetOption.voterIds || []).includes(
        user.userId,
      );
      if (alreadyVotedForOption) {
        throw new BadRequestException('User has already voted for this option');
      }

      if (!targetOption.voterIds) targetOption.voterIds = [];
      targetOption.voterIds.push(user.userId);
      targetOption.votes = targetOption.voterIds.length;
    } else {
      // Single-choice: clear the user's previous vote (if any) before applying
      // the new one. Skip the no-op case where they're voting for the same
      // option twice saves a write and avoids accidentally double-counting.
      if (targetOption.voterIds?.includes(user.userId)) {
        return new ResponseObject({
          statusCode: HttpStatus.OK,
          message: 'You already voted for this option',
          data: poll,
        });
      }
      poll.options.forEach((opt) => {
        if (!opt.voterIds) opt.voterIds = [];
        if (opt.voterIds.includes(user.userId)) {
          opt.voterIds = opt.voterIds.filter((uid) => uid !== user.userId);
          opt.votes = opt.voterIds.length;
        }
      });

      if (!targetOption.voterIds) targetOption.voterIds = [];
      targetOption.voterIds.push(user.userId);
      targetOption.votes = targetOption.voterIds.length;
    }

    const saved = await this.pollRepository.save(poll);

    // Fire-and-forget: don't make the user wait on cache cleanup.
    void this.cacheInvalidator.invalidate(CacheKeys.pollBaseKey);

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Vote cast successfully',
      data: saved,
    });
  }
}
