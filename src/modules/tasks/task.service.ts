import {
  BadRequestException,
  ForbiddenException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, In, Repository } from 'typeorm';
import { TaskEntity } from './entities/task.entity';
import { RequestWithUser } from '../auth/decorators/get-user.decorator';
import { ResponseObject } from '../../common/api-response.model';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationCategory } from '../../common/enums/notification-category.enum';
import { NotificationPriority } from '../../common/enums/notification-priority.enum';
import { CacheInvalidators } from 'src/common/helper/cache/cacheInvalidator.helper';
import { CacheKeys } from 'src/common/helper/cache/chacheKeys.helper';
import { eROLE } from 'src/common/enums/role.enums';

@Injectable()
export class TaskService {
  constructor(
    @InjectRepository(TaskEntity)
    private readonly taskRepository: Repository<TaskEntity>,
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

    const queryBuilder = this.taskRepository.createQueryBuilder('task');

    if (user.organisationId) {
      queryBuilder.where('task.organisationId = :organisationId', {
        organisationId: user.organisationId,
      });
    }

    if (query) {
      const searchFilter = new Brackets((qb) => {
        qb.where('task.title LIKE :query', { query: `%${query}%` }).orWhere(
          'task.description LIKE :query',
          { query: `%${query}%` },
        );
      });
      user.organisationId
        ? queryBuilder.andWhere(searchFilter)
        : queryBuilder.where(searchFilter);
    }

    if (status && status !== 'All') {
      queryBuilder.andWhere('task.status = :status', {
        status: status.toUpperCase(),
      });
    }

    queryBuilder.orderBy('task.createdAt', 'DESC').take(limit).skip(skip);

    const [tasks, total] = await queryBuilder.getManyAndCount();
    const totalPages = Math.ceil(total / limit);

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Tasks retrieved successfully',
      data: tasks,
      pageInfo: {
        totalRecords: total,
        totalPages: totalPages,
        currentPage: page,
        isLast: page >= totalPages,
      },
    });
  }

  async create(user: RequestWithUser, dto: CreateTaskDto) {
    const task = this.taskRepository.create({
      ...dto,
      organisationId: user.organisationId,
      createdBy: user.userId,
    });

    const saved = await this.taskRepository.save(task);

    // Fire-and-forget — same reasoning as in update(): keep the create
    // response fast for the user; notifications are non-critical.
    if (saved.assigneeId) {
      void this.notificationsService
        .create(user, {
          title: 'New Task Assigned',
          message: `You have been assigned a new task: ${saved.title}`,
          category: NotificationCategory.SYSTEM,
          priority: NotificationPriority.NORMAL,
          recipientId: saved.assigneeId,
          senderId: user.userId,
          senderName: 'System',
          type: 'TASK_ASSIGNMENT',
          content: saved.description || '',
          isRead: false,
          targetRoute: `/tasks/${saved.id}`,
        })
        .catch((err) =>
          console.error('[tasks] assignment notification failed', err),
        );
    }

    return new ResponseObject({
      statusCode: HttpStatus.CREATED,
      message: 'Task saved successfully',
      data: saved,
    });
  }

  async findOne(user: RequestWithUser, id: string) {
    const findOptions: any = { where: { id } };
    if (user.organisationId) {
      findOptions.where.organisationId = user.organisationId;
    }

    const task = await this.taskRepository.findOne(findOptions);

    if (!task) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }

    // Note: removed the cache invalidation that was here — invalidating on
    // every read is both wrong (reads shouldn't mutate state) and pointless
    // (we no longer cache list/detail responses on the controller).

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Task retrieved successfully',
      data: task,
    });
  }

  async update(
    user: RequestWithUser,
    id: string,
    updateTaskDto: UpdateTaskDto,
  ) {
    // BUG FIX: TaskEntity marks organisationId, createdBy and version with
    // `select: false`. A plain findOne() / preload() therefore loads the row
    // WITHOUT those columns, and the subsequent save() writes them back as
    // null — Postgres then rejects with NOT NULL violation (the 500 the user
    // saw on every task update). We use a query builder with addSelect so the
    // entity is fully hydrated, then merge + save normally.
    const qb = this.taskRepository
      .createQueryBuilder('task')
      .addSelect(['task.organisationId', 'task.createdBy', 'task.version'])
      .where('task.id = :id', { id });
    if (user.organisationId) {
      qb.andWhere('task.organisationId = :orgId', { orgId: user.organisationId });
    }
    const existing = await qb.getOne();
    if (!existing) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }

    // Board members can only change tasks assigned to them.
    if (user.role === eROLE.BOARD_MEMBER && existing.assigneeId !== user.userId) {
      throw new ForbiddenException('You can only update tasks assigned to you');
    }

    const previousStatus = existing.status;

    // Merge only the provided fields. Object.assign skips no keys, so we let
    // the DTO's class-validator @IsOptional handling drop empty values before
    // they reach us. Critically, organisationId / createdBy stay intact.
    Object.assign(existing, updateTaskDto);

    const saved = await this.taskRepository.save(existing);

    if (updateTaskDto.status && updateTaskDto.status !== previousStatus) {
      // Pick a real recipient (legacy tasks may have null createdBy — fall
      // back to the assignee, then to the actor) and fire the notification
      // off the request path. Awaiting it here was adding seconds to the
      // PATCH response, which manifested on the client as
      // "timeout of 30000ms exceeded" even though the row had already been
      // updated successfully. Notifications are non-critical, so log on
      // failure and move on without blocking the user's save.
      const recipientId = saved.createdBy || saved.assigneeId || user.userId;
      if (recipientId) {
        void this.notificationsService
          .create(user, {
            title: 'Task Status Updated',
            message: `Task "${saved.title}" is now ${saved.status}`,
            category: NotificationCategory.SYSTEM,
            priority: NotificationPriority.NORMAL,
            recipientId,
            senderId: user.userId,
            senderName: 'System',
            type: 'TASK_UPDATE',
            content: `Status changed to ${saved.status}`,
            isRead: false,
            targetRoute: `/tasks/${saved.id}`,
          })
          .catch((err) =>
            console.error('[tasks] status-change notification failed', err),
          );
      }
    }

    await this.cacheInvalidator.invalidate(CacheKeys.taskBaseKey);

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Task updated successfully',
      data: saved,
    });
  }

  async remove(user: RequestWithUser, id: string) {
    const response = await this.findOne(user, id);
    const deleted = await this.taskRepository.remove(response.data!);

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Task deleted successfully',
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

    const tasksToRemove = await this.taskRepository.find(findOptions);

    if (tasksToRemove.length === 0) {
      throw new NotFoundException('No tasks found with the provided IDs');
    }

    const deletedItems = await this.taskRepository.remove(tasksToRemove);

    await this.cacheInvalidator.invalidate(CacheKeys.taskBaseKey);

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: `${deletedItems.length} tasks deleted successfully`,
      data: deletedItems,
    });
  }
}
