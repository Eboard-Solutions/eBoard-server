import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateAnnouncementDto } from './dto/create-announcement.dto';
import { UpdateAnnouncementDto } from './dto/update-announcement.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, In, Repository } from 'typeorm';
import { AnnouncementEntity } from './entities/announcement.entity';

@Injectable()
export class AnnouncementService {
  @InjectRepository(AnnouncementEntity)
  private announcementRepository: Repository<AnnouncementEntity>;

  async findAll(query: string = "", category: string = "All", page: number = 1) {
    const limit = 10;
    const skip = (page - 1) * limit;

    const queryBuilder = this.announcementRepository.createQueryBuilder('announcement');

    // Text Search
    if (query) {
      queryBuilder.andWhere(
        new Brackets((qb) => {
          qb.where('announcement.title LIKE :query', { query: `%${query}%` })
            .orWhere('announcement.content LIKE :query', { query: `%${query}%` });
        }),
      );
    }

    switch (category.toLowerCase()) {
      case 'pinned':
        queryBuilder.andWhere('announcement.isPinned = :isPinned', { isPinned: true });
        break;
      case 'recent':
      
        const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
        queryBuilder.andWhere('announcement.publishedAt >= :sevenDaysAgo', { sevenDaysAgo });
        break;
      default:
        break;
    }

    queryBuilder
      .orderBy('announcement.isPinned', 'DESC')
      .addOrderBy('announcement.publishedAt', 'DESC')
      .take(limit)
      .skip(skip);

    const [announcements, total] = await queryBuilder.getManyAndCount();

    return {
      message: "Announcements retrieved successfully",
      statusCode: 200,
      data: announcements,
      pageSize: limit,
      totalRecords: total,
    };
  }

  async create(dto: CreateAnnouncementDto) {
    const announcement = this.announcementRepository.create(dto);
    const saved = await this.announcementRepository.save(announcement);

    return {
      message: "Announcement saved successfully",
      data: saved,
    };
  }

  async findOne(id: string) {
    const announcement = await this.announcementRepository.findOneBy({ id });

    if (!announcement) {
      throw new NotFoundException(`Announcement with ID ${id} not found`);
    }

    return {
      data: announcement
    };
  }

  async update(id: string, updateDto: UpdateAnnouncementDto) {
    const announcement = await this.announcementRepository.preload({
      id: id,
      ...updateDto,
    });

    if (!announcement) {
      throw new NotFoundException(`Announcement with ID ${id} not found`);
    }

    const saved = await this.announcementRepository.save(announcement);
    return {
      message: "Announcement updated successfully",
      data: saved
    };
  }

  async remove(id: string) {
    const response = await this.findOne(id);
    const deleted = await this.announcementRepository.remove(response.data);

    return {
      message: "Announcement deleted successfully",
      data: deleted
    };
  }

  async removeMany(ids: string[]) {
    if (!ids || ids.length === 0) {
      throw new BadRequestException('No IDs provided for deletion');
    }

    const announcementsToRemove = await this.announcementRepository.find({
      where: { id: In(ids) }
    });

    if (announcementsToRemove.length === 0) {
      throw new NotFoundException('No announcements found with the provided IDs');
    }

    const deletedItems = await this.announcementRepository.remove(announcementsToRemove);

    return {
      message: `${deletedItems.length} announcements deleted successfully`,
      data: deletedItems
    };
  }
}