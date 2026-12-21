import {
  BadRequestException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateAnnouncementDto } from './dto/create-announcement.dto';
import { UpdateAnnouncementDto } from './dto/update-announcement.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, In, Repository } from 'typeorm';
import { AnnouncementEntity } from './entities/announcement.entity';
import { RequestWithUser } from '../auth/decorators/get-user.decorator';
import { ResponseObject } from '../../common/api-response.model';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationCategory } from '../../common/enums/notification-category.enum';
import { NotificationPriority } from '../../common/enums/notification-priority.enum';
import { CacheInvalidators } from 'src/common/helper/cache/cacheInvalidator.helper';
import { CacheKeys } from 'src/common/helper/cache/chacheKeys.helper';

@Injectable()
export class AnnouncementService {
  constructor(
    @InjectRepository(AnnouncementEntity)
    private readonly announcementRepository: Repository<AnnouncementEntity>,
    private readonly notificationsService: NotificationsService,
    private cacheInvalidator: CacheInvalidators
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
      this.announcementRepository.createQueryBuilder('announcement');

    if (user.organisationId) {
      queryBuilder.where('announcement.organisationId = :organisationId', {
        organisationId: user.organisationId,
      });
    }

    if (query) {
      const searchFilter = new Brackets((qb) => {
        qb.where('announcement.title ILIKE :query', {
          query: `%${query}%`,
        }).orWhere('announcement.content ILIKE :query', {
          query: `%${query}%`,
        });
      });
      user.organisationId
        ? queryBuilder.andWhere(searchFilter)
        : queryBuilder.where(searchFilter);
    }

    if (category && category !== 'All') {
      switch (category.toLowerCase()) {
        case 'pinned':
          queryBuilder.andWhere('announcement.isPinned = :isPinned', {
            isPinned: true,
          });
          break;
        case 'recent':
          const sevenDaysAgo = new Date();
          sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
          const sevenDaysAgoTimestamp = sevenDaysAgo.getTime();
          queryBuilder.andWhere('announcement.publishedAt >= :sevenDaysAgo', {
            sevenDaysAgo: sevenDaysAgoTimestamp,
          });
          break;
      }
    }

    queryBuilder
      .orderBy('announcement.isPinned', 'DESC')
      .addOrderBy('announcement.publishedAt', 'DESC')
      .take(limit)
      .skip(skip);

    const [announcements, total] = await queryBuilder.getManyAndCount();
    const totalPages = Math.ceil(total / limit);

    return {
      statusCode: HttpStatus.OK,
      message: 'Announcements retrieved successfully',
      data: announcements,
      totalRecords: total,
      totalPages: totalPages,
      currentPage: page,
      isLast: page >= totalPages,
    };
  }

  async create(user: RequestWithUser, dto: CreateAnnouncementDto) {
    const announcement = this.announcementRepository.create({
      ...dto,
      organisationId: user.organisationId,
      publishedBy: user.userId,
    });

    const saved = await this.announcementRepository.save(announcement);

    await this.notificationsService.create(user, {
      title: `New Announcement: ${saved.title}`,
      message: saved.content.substring(0, 100),
      category: NotificationCategory.SYSTEM,
      priority: NotificationPriority.NORMAL,
      recipientId: 'ALL',
      senderId: user.userId,
      senderName: user.email,
      type: 'ANNOUNCEMENT',
      content: saved.content,
      isRead: false,
      targetRoute: `/announcements/${saved.id}`,
    });

    await this.cacheInvalidator.invalidate(CacheKeys.announcementBaseKey)

    return new ResponseObject({
      statusCode: HttpStatus.CREATED,
      message: 'Announcement saved and broadcasted successfully',
      data: saved,
    });
  }

  async findOne(user: RequestWithUser, id: string) {
    const findOptions: any = { where: { id } };
    if (user.organisationId) {
      findOptions.where.organisationId = user.organisationId;
    }

    const announcement = await this.announcementRepository.findOne(findOptions);

    if (!announcement) {
      throw new NotFoundException(`Announcement with ID ${id} not found`);
    }

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Announcement retrieved successfully',
      data: announcement,
    });
  }

  async update(
    user: RequestWithUser,
    id: string,
    updateDto: UpdateAnnouncementDto,
  ) {
    const findOptions: any = { where: { id } };
    if (user.organisationId) {
      findOptions.where.organisationId = user.organisationId;
    }

    // Same `select: false` trap as TaskService.update organisationId,
    // publishedBy, version are hidden from default selects, so a plain
    // findOne()+preload() loses them and save() writes nulls into NOT NULL
    // columns (500). Fully hydrate via query builder, then merge + save.
    const existing = await this.announcementRepository
      .createQueryBuilder('a')
      .addSelect(['a.organisationId', 'a.publishedBy', 'a.version'])
      .where('a.id = :id', { id })
      .andWhere(user.organisationId ? 'a.organisationId = :orgId' : '1=1', {
        orgId: user.organisationId,
      })
      .getOne();
    if (!existing) {
      throw new NotFoundException(`Announcement with ID ${id} not found`);
    }

    Object.assign(existing, updateDto);
    const saved = await this.announcementRepository.save(existing);

    await this.cacheInvalidator.invalidate(CacheKeys.announcementBaseKey)

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Announcement updated successfully',
      data: saved,
    });
  }

  async remove(user: RequestWithUser, id: string) {
    const response = await this.findOne(user, id);
    const deleted = await this.announcementRepository.remove(response.data!);

    await this.cacheInvalidator.invalidate(CacheKeys.announcement(id))
    await this.cacheInvalidator.invalidate(CacheKeys.announcements)

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Announcement deleted successfully',
      data: deleted,
    });
  }

  async markAsRead(user: RequestWithUser, id: string) {
    const existing = await this.announcementRepository
      .createQueryBuilder('a')
      .addSelect(['a.organisationId', 'a.publishedBy', 'a.version'])
      .where('a.id = :id', { id })
      .andWhere(user.organisationId ? 'a.organisationId = :orgId' : '1=1', {
        orgId: user.organisationId,
      })
      .getOne();

    if (!existing) {
      throw new NotFoundException(`Announcement with ID ${id} not found`);
    }

    const readBy = existing.readBy ?? [];
    if (readBy.some((r) => r.userId === user.userId)) {
      return new ResponseObject({
        statusCode: HttpStatus.OK,
        message: 'Already marked as read',
        data: existing,
      });
    }

    readBy.push({ userId: user.userId, readAt: Date.now() });
    existing.readBy = readBy;
    const saved = await this.announcementRepository.save(existing);

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Announcement marked as read',
      data: saved,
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

    const announcementsToRemove =
      await this.announcementRepository.find(findOptions);

    if (announcementsToRemove.length === 0) {
      throw new NotFoundException(
        'No announcements found with the provided IDs',
      );
    }

    const deletedItems = await this.announcementRepository.remove(
      announcementsToRemove,
    );

    await this.cacheInvalidator.invalidate(CacheKeys.announcementBaseKey)

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: `${deletedItems.length} announcements deleted successfully`,
      data: deletedItems,
    });
  }
}
