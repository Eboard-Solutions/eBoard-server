import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateAnnouncementDto } from './dto/create-announcement.dto';
import { UpdateAnnouncementDto } from './dto/update-announcement.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, In, Repository } from 'typeorm';
import { AnnouncementEntity } from './entities/announcement.entity';
import { RequestWithUser } from '../auth/decorators/get-user.decorator';

@Injectable()
export class AnnouncementService {
  constructor(
    @InjectRepository(AnnouncementEntity)
    private readonly announcementRepository: Repository<AnnouncementEntity>,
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
        qb.where('announcement.title LIKE :query', {
          query: `%${query}%`,
        }).orWhere('announcement.content LIKE :query', { query: `%${query}%` });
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
          const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
          queryBuilder.andWhere('announcement.publishedAt >= :sevenDaysAgo', {
            sevenDaysAgo,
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

    return {
      message: 'Announcements retrieved successfully',
      statusCode: 200,
      data: announcements,
      pageSize: limit,
      totalRecords: total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
    };
  }

  async create(user: RequestWithUser, dto: CreateAnnouncementDto) {
    const announcement = this.announcementRepository.create({
      ...dto,
      organisationId: user.organisationId,
      publishedBy: user.userId,
    });

    const saved = await this.announcementRepository.save(announcement);

    return {
      message: 'Announcement saved successfully',
      data: saved,
    };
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

    return {
      data: announcement,
    };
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

    const existing = await this.announcementRepository.findOne(findOptions);
    if (!existing) {
      throw new NotFoundException(`Announcement with ID ${id} not found`);
    }

    const preloadOptions: any = {
      id: id,
      ...updateDto,
    };
    if (user.organisationId) {
      preloadOptions.organisationId = user.organisationId;
    }

    const announcement =
      await this.announcementRepository.preload(preloadOptions);

    if (!announcement) {
      throw new BadRequestException('Failed to update announcement');
    }

    const saved = await this.announcementRepository.save(announcement);
    return {
      message: 'Announcement updated successfully',
      data: saved,
    };
  }

  async remove(user: RequestWithUser, id: string) {
    const response = await this.findOne(user, id);
    const deleted = await this.announcementRepository.remove(response.data);

    return {
      message: 'Announcement deleted successfully',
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

    return {
      message: `${deletedItems.length} announcements deleted successfully`,
      data: deletedItems,
    };
  }
}
