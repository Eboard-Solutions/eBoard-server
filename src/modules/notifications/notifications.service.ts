import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Like, Repository } from 'typeorm';
import { NotificationEntity } from './entities/notification.entity';
import { NotificationsGateway } from './notifications.gateway';

@Injectable()
export class NotificationsService {

  constructor(private readonly notificationsGateway: NotificationsGateway){}

  @InjectRepository(NotificationEntity)
  private notificationRepository: Repository<NotificationEntity>

async findAll(query: string = "", category: string = "All", page: number = 1) {
  const limit = 10;
  const skip = (page - 1) * limit;

  const queryBuilder = this.notificationRepository.createQueryBuilder('notification');

  if (query) {
    queryBuilder.andWhere(
      new Brackets((qb) => {
        qb.where('notification.title LIKE :query', { query: `%${query}%` })
          .orWhere('notification.message LIKE :query', { query: `%${query}%` });
      }),
    );
  }

  if (category && category !== 'All') {
    queryBuilder.andWhere(
      new Brackets((qb) => {
        if (category === 'Unread') {
          qb.where('notification.isRead = :isRead', { isRead: false });
        } else if (category === 'Urgent') {
          qb.where('notification.priority = :priority', { priority: 'URGENT' });
        } else {
         queryBuilder.andWhere('notification.category = :category', { 
        category: category.toUpperCase() 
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
    message: "Notifications retrieved successfully",
    statusCode: 200,
    data: notifications,
    pageSize:limit,
    totalRecords:total,
  };
}

  async create(dto: CreateNotificationDto) {
    const notification = this.notificationRepository.create(dto);

    if (!dto.recipientId || dto.recipientId === 'ALL') {
      notification.isRead = true
    this.notificationsGateway.sendToAll(notification);
  } else {
    this.notificationsGateway.sendToOne(dto.recipientId, notification);
  }

  const saved = await this.notificationRepository.save(notification)

    return {
      message: "Message saved successfully",
      data: saved,
    }
  }

 async findOne(id: string) {
    const notification = await this.notificationRepository.findOneBy({ id });
    
  if (!notification) {  
      throw new NotFoundException(`Notification with ID ${id} not found`);
    }
    
    return {
      data: notification
    }
  }

  async update(id: string, updateNotificationDto: UpdateNotificationDto) {
    const notification = await this.notificationRepository.preload({
      id: id,
      ...updateNotificationDto,
    });

    if (!notification) {
      throw new NotFoundException(`Notification with ID ${id} not found`);
    }

    const saved = await this.notificationRepository.save(notification);
    return {
      message: "Notification saved successfully",
      data: saved
    }
  }

    async remove(id: string) {
    const notification = await this.findOne(id);
    
    const deleted = await this.notificationRepository.remove(notification.data);

    return {
      message: "Notification deleted successfully",
      data: deleted 
    };
  }

  async removeMany(ids: string[]) {
    if (!ids || ids.length === 0) {
      throw new BadRequestException('No IDs provided for deletion');
    }

    const notificationsToRemove = await this.notificationRepository.findByIds(ids);

    if (notificationsToRemove.length === 0) {
      throw new NotFoundException('No notifications found with the provided IDs');
    }

    const deletedItems = await this.notificationRepository.remove(notificationsToRemove);

    return {
      message: `${deletedItems.length} notifications deleted successfully`,
      data: deletedItems 
    };
  }
}
