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
import { TaskStatus } from 'src/common/enums/task-status.enum';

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

    // Fire-and-forget same reasoning as in update(): keep the create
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

    // Note: removed the cache invalidation that was here invalidating on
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
    // null Postgres then rejects with NOT NULL violation (the 500 the user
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

    // ── Service-level role authorization ────────────────────────────────
    // Defence-in-depth on top of the controller's @Roles. Without an explicit
    // allowlist here, any future caller (e.g. an internal service) could PATCH
    // without going through the controller's guard.
    const role = user.role as eROLE | undefined;
    const ALLOWED_ROLES: eROLE[] = [
      eROLE.SUPER_ADMIN,
      eROLE.ORG_ADMIN,
      eROLE.SECRETARY,
      eROLE.BOARD_MEMBER,
    ];
    if (!role || !ALLOWED_ROLES.includes(role)) {
      throw new ForbiddenException('Your role is not permitted to update tasks');
    }

    // Board members may update a task only if they own a stake in it
    // either as the assignee or the original creator. The previous version
    // only allowed assignees, which 403'd legitimate edits to tasks members
    // had created themselves.
    const isBoardMember = role === eROLE.BOARD_MEMBER;
    if (isBoardMember) {
      const isAssignee = existing.assigneeId === user.userId;
      const isCreator  = existing.createdBy  === user.userId;
      if (!isAssignee && !isCreator) {
        throw new ForbiddenException('You can only update tasks assigned to you or created by you');
      }
      // Board members cannot reassign or change who created a task those
      // are admin-only operations. Silently rejecting these instead of
      // dropping them keeps the audit trail honest.
      if (
        updateTaskDto.assigneeId !== undefined &&
        updateTaskDto.assigneeId !== existing.assigneeId
      ) {
        throw new ForbiddenException('Only an admin can reassign a task');
      }
    }

    const previousStatus    = existing.status;
    const previousAssignee  = existing.assigneeId;

    Object.assign(existing, updateTaskDto);

    if (existing.status === TaskStatus.COMPLETED && previousStatus !== TaskStatus.COMPLETED) {
      existing.completedAt = existing.completedAt || Date.now();
      existing.completedBy = existing.completedBy || user.userId;
    } else if (existing.status !== TaskStatus.COMPLETED && previousStatus === TaskStatus.COMPLETED) {
      existing.completedAt = null as any;
      existing.completedBy = null as any;
    }

    const saved = await this.taskRepository.save(existing);

    // ── Status-change notifications ─────────────────────────────────────
    // Bug previously: only fired to `createdBy || assigneeId || actor`, which
    // meant that when an admin changed an assignee's task, the assignee never
    // saw a notification. Now we fan out to every stakeholder (creator AND
    // assignee, deduped, excluding the actor themselves), with the actor's
    // userId as senderId so the UI can render "Changed by X" properly.
    const statusChanged = !!updateTaskDto.status && updateTaskDto.status !== previousStatus;
    if (statusChanged) {
      const stakeholders = new Set<string>();
      if (saved.createdBy)  stakeholders.add(saved.createdBy);
      if (saved.assigneeId) stakeholders.add(saved.assigneeId);
      // Don't notify the actor about their own action.
      stakeholders.delete(user.userId);

      for (const recipientId of stakeholders) {
        void this.notificationsService
          .create(user, {
            title: 'Task Status Updated',
            message: `Task "${saved.title}" is now ${saved.status}`,
            category: NotificationCategory.SYSTEM,
            priority: NotificationPriority.NORMAL,
            recipientId,
            senderId: user.userId,
            // Use a neutral sender label; the senderId lets the UI resolve
            // the actor's real name when it renders.
            senderName: 'Task update',
            type: 'TASK_UPDATE',
            content: `Status changed from ${previousStatus} to ${saved.status}`,
            isRead: false,
            // Path is interpreted by the client portal, which routes board
            // members to /board/tasks and admins to /tasks based on role.
            targetRoute: `/tasks/${saved.id}`,
          })
          .catch((err) =>
            console.error('[tasks] status-change notification failed', err),
          );
      }
    }

    // Re-assignment notification admins moving a task to a new owner.
    // Without this, the new assignee had no idea a task had landed on them
    // until they refreshed the Tasks page.
    const assigneeChanged =
      !!updateTaskDto.assigneeId &&
      updateTaskDto.assigneeId !== previousAssignee;
    if (assigneeChanged && saved.assigneeId && saved.assigneeId !== user.userId) {
      void this.notificationsService
        .create(user, {
          title: 'Task Assigned to You',
          message: `You've been assigned "${saved.title}"`,
          category: NotificationCategory.SYSTEM,
          priority: NotificationPriority.NORMAL,
          recipientId: saved.assigneeId,
          senderId: user.userId,
          senderName: 'Task assignment',
          type: 'TASK_ASSIGNED',
          content: `Due ${saved.dueDate ? new Date(saved.dueDate).toISOString() : 'soon'}`,
          isRead: false,
          targetRoute: `/tasks/${saved.id}`,
        })
        .catch((err) =>
          console.error('[tasks] assignee-change notification failed', err),
        );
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
