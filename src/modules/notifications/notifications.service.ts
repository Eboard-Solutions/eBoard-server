import {
  BadRequestException,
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

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
    private readonly notificationsGateway: NotificationsGateway,
  ) {}

  async findAll(
    user: RequestWithUser,
    query: string = '',
    category: string = 'All',
    page: number = 1,
  ) {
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

    return {
      message: 'Notifications retrieved successfully',
      statusCode: 200,
      data: notifications,
      pageSize: limit,
      totalRecords: total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
    };
  }

  async create(user: RequestWithUser, dto: CreateNotificationDto) {
    const notification = this.notificationRepository.create({
      ...dto,
      organisationId: user.organisationId,
    });

    if (!dto.recipientId || dto.recipientId === 'ALL') {
      notification.isRead = true;
      this.notificationsGateway.sendToAll(notification);
    } else {
      this.notificationsGateway.sendToOne(dto.recipientId, notification);
    }

    const saved = await this.notificationRepository.save(notification);

    return {
      message: 'Notification saved successfully',
      data: saved,
    };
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

    return {
      data: notification,
    };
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

    const preloadOptions: any = {
      id: id,
      ...updateNotificationDto,
    };
    if (user.organisationId) {
      preloadOptions.organisationId = user.organisationId;
    }

    const notification =
      await this.notificationRepository.preload(preloadOptions);

    if (!notification) {
      throw Error('Failed to update');
    }

    const saved = await this.notificationRepository.save(notification);
    return {
      message: 'Notification updated successfully',
      data: saved,
    };
  }

  async remove(user: RequestWithUser, id: string) {
    const findOptions: any = { where: { id } };
    if (user.organisationId) {
      findOptions.where.organisationId = user.organisationId;
    }

    const notification = await this.notificationRepository.findOne(findOptions);

    if (!notification) {
      throw new NotFoundException(
        'Notification does not exist or access denied',
      );
    }

    const deleted = await this.notificationRepository.remove(notification);

    return {
      message: 'Notification deleted successfully',
      data: deleted,
    };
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

    return {
      message: `${deletedItems.length} notifications deleted successfully`,
      data: deletedItems,
    };
  }
}
