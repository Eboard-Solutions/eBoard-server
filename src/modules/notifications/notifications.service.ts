import {
  BadRequestException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, In, Repository } from 'typeorm';
import { Notification } from './entities/notification.entity';
import { NotificationsGateway } from './notifications.gateway';
import { RequestWithUser } from '../auth/decorators/get-user.decorator';
import { ResponseObject } from '../../common/api-response.model';
import { CacheInvalidators } from '../../common/helper/cache/cacheInvalidator.helper';
import { CacheKeys } from '../../common/helper/cache/chacheKeys.helper';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
    private readonly notificationsGateway: NotificationsGateway,
    private cacheInvalidator: CacheInvalidators
  ) {}

  async findAll(
    user: RequestWithUser,
    query: string = '',
    category: string = 'All',
    page: number = 1,
  ) {
    console.log("In service")

    const limit = 10;
    const skip = (page - 1) * limit;

    const queryBuilder =
      this.notificationRepository.createQueryBuilder('notification');

    if (user.organisationId) {
      queryBuilder.where('notification.organisationId = :organisationId', {
        organisationId: user.organisationId,
      });
    }

    if (query) {
      const searchFilter = new Brackets((qb) => {
        qb.where('notification.title LIKE :query', {
          query: `%${query}%`,
        }).orWhere('notification.message LIKE :query', { query: `%${query}%` });
      });
      user.organisationId
        ? queryBuilder.andWhere(searchFilter)
        : queryBuilder.where(searchFilter);
    }

    if (category && category !== 'All') {
      queryBuilder.andWhere(
        new Brackets((qb) => {
          if (category === 'Unread') {
            qb.where('notification.isRead = :isRead', { isRead: false });
          } else if (category === 'Urgent') {
            qb.where('notification.priority = :priority', {
              priority: 'URGENT',
            });
          } else {
            qb.where('notification.category = :category', {
              category: category.toUpperCase(),
            });
          }
        }),
      );
    }

    queryBuilder
      .orderBy('notification.timestamp', 'DESC')
      .take(limit)
      .skip(skip);

    const [notifications, total] = await queryBuilder.getManyAndCount();
    const totalPages = Math.ceil(total / limit);

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Notifications retrieved successfully',
      data: notifications,
      pageInfo: {
        totalRecords: total,
        totalPages: totalPages,
        currentPage: page,
        isLast: page >= totalPages,
      },
    });
  }

  async create(user: RequestWithUser, dto: CreateNotificationDto) {
    const notification = this.notificationRepository.create({
      ...dto,
      organisationId: user.organisationId,
    });

    const saved = await this.notificationRepository.save(notification);

    if (!dto.recipientId || dto.recipientId.toLowerCase() === 'all') {
      this.notificationsGateway.sendToAll(saved);
    } else {
      this.notificationsGateway.sendToOne(dto.recipientId, saved);
    }

    await this.cacheInvalidator.invalidate(CacheKeys.notificationBaseKey)

    return new ResponseObject({
      statusCode: HttpStatus.CREATED,
      message: 'Notification saved successfully',
      data: saved,
    });
  }

  async findOne(user: RequestWithUser, id: string) {
    const findOptions: any = { where: { id } };
    if (user.organisationId) {
      findOptions.where.organisationId = user.organisationId;
    }

    const notification = await this.notificationRepository.findOne(findOptions);

    if (!notification) {
      throw new NotFoundException(`Notification with ID ${id} not found`);
    }

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Notification retrieved successfully',
      data: notification,
    });
  }

  async update(
    user: RequestWithUser,
    id: string,
    updateNotificationDto: UpdateNotificationDto,
  ) {
    const findOptions: any = { where: { id } };
    if (user.organisationId) {
      findOptions.where.organisationId = user.organisationId;
    }

    const existing = await this.notificationRepository.findOne(findOptions);
    if (!existing) {
      throw new NotFoundException(`Notification with ID ${id} not found`);
    }

    const notification = await this.notificationRepository.preload({
      id: id,
      ...updateNotificationDto,
      organisationId: user.organisationId
        ? user.organisationId
        : existing.organisationId,
    });


    await this.cacheInvalidator.invalidate(CacheKeys.notificationBaseKey)

    if (!notification) {
      throw new BadRequestException('Failed to update notification');
    }

    const saved = await this.notificationRepository.save(notification);
    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Notification updated successfully',
      data: saved,
    });
  }

  async bulkUpdateRead(user: RequestWithUser, ids: string[]) {
    await this.notificationRepository.update(
      { id: In(ids), organisationId: user.organisationId },
      { isRead: true },
    );

    await this.cacheInvalidator.invalidate(CacheKeys.notificationBaseKey)

    return new ResponseObject({
      statusCode: 200,
      message: 'Notifications marked as read',
    });
  }

  async markAllRead(user: RequestWithUser) {
    const where: Record<string, unknown> = {
      recipientId: user.userId,
      isRead: false,
    };

    if (user.organisationId) {
      where.organisationId = user.organisationId;
    }

    const updateResult = await this.notificationRepository.update(where, { isRead: true });

    await this.cacheInvalidator.invalidate(CacheKeys.notificationBaseKey);

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'All notifications marked as read',
      data: { affected: updateResult.affected ?? 0 },
    });
  }

  async remove(user: RequestWithUser, id: string) {
    const response = await this.findOne(user, id);
    const deleted = await this.notificationRepository.remove(response.data!);

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Notification deleted successfully',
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

    const notificationsToRemove =
      await this.notificationRepository.find(findOptions);

    if (notificationsToRemove.length === 0) {
      throw new NotFoundException(
        'No notifications found with the provided IDs',
      );
    }
    
    
    const deletedItems = await this.notificationRepository.remove(
      notificationsToRemove,
    );
    
    await this.cacheInvalidator.invalidate(CacheKeys.notificationBaseKey)

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: `${deletedItems.length} notifications deleted successfully`,
      data: deletedItems,
    });
  }

  async clearAll(user: RequestWithUser) {
    await this.notificationRepository.delete({
      organisationId: user.organisationId,
      recipientId: user.userId,
    });

    await this.cacheInvalidator.invalidate(CacheKeys.notificationBaseKey)

    return new ResponseObject({
      statusCode: 200,
      message: 'All notifications cleared',
    });
  }
}
