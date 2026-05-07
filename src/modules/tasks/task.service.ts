import {
  BadRequestException,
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

    await this.notificationsService.create(user, {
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
    });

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

    await this.cacheInvalidator.invalidate(CacheKeys.taskBaseKey);
    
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
    const findOptions: any = { where: { id } };
    if (user.organisationId) {
      findOptions.where.organisationId = user.organisationId;
    }

    const existing = await this.taskRepository.findOne(findOptions);
    if (!existing) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }

    const task = await this.taskRepository.preload({
      id: id,
      ...updateTaskDto,
      organisationId: user.organisationId
        ? user.organisationId
        : existing.organisationId,
    });

    if (!task) {
      throw new BadRequestException('Failed to update task');
    }

    const saved = await this.taskRepository.save(task);

    if (updateTaskDto.status && updateTaskDto.status !== existing.status) {
      await this.notificationsService.create(user, {
        title: 'Task Status Updated',
        message: `Task "${saved.title}" is now ${saved.status}`,
        category: NotificationCategory.SYSTEM,
        priority: NotificationPriority.NORMAL,
        recipientId: saved.createdBy,
        senderId: user.userId,
        senderName: 'System',
        type: 'TASK_UPDATE',
        content: `Status changed to ${saved.status}`,
        isRead: false,
        targetRoute: `/tasks/${saved.id}`,
      });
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
