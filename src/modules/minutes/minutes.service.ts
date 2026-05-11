import {
  BadRequestException,
  ForbiddenException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateMinutesDto, UpdateMinutesDto } from './dto/index';
import { InjectRepository } from '@nestjs/typeorm';
import { MeetingMinutes, MinuteItem } from './entities';
import { User } from '../users/entities/user.entity';
import { Repository } from 'typeorm';
import { eMINUTES_STATUS } from '../../common/enums/meeting.enum';
import {
  ApproveMinutesDto,
  CreateMinuteItemDto,
  // SubmitForReviewDto,
  UpdateMinuteItemDto,
} from './dto';
import { EmailService } from '../email/email.service';
import { Meeting } from '../meetings/entities';
import { ResponseObject } from '../../common/api-response.model';
import { Brackets } from 'typeorm';
import { RequestWithUser } from '../auth/decorators/get-user.decorator';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationCategory } from '../../common/enums/notification-category.enum';
import { NotificationPriority } from '../../common/enums/notification-priority.enum';
import { CacheInvalidators } from '../../common/helper/cache/cacheInvalidator.helper';
import { CacheKeys } from '../../common/helper/cache/chacheKeys.helper';

@Injectable()
export class MinutesService {
  constructor(
    @InjectRepository(MeetingMinutes)
    private minutesRepo: Repository<MeetingMinutes>,
    @InjectRepository(MinuteItem)
    private minuteItemRepo: Repository<MinuteItem>,
    @InjectRepository(User)
    private userRepo: Repository<User>,
    @InjectRepository(Meeting)
    private meetingRepo: Repository<Meeting>,
    private readonly notificationsService: NotificationsService,
    private readonly emailService: EmailService,
    private cacheInvalidator: CacheInvalidators
  ) {}

  async createMinutes(
    organisationId: string,
    userId: string,
    createDto: CreateMinutesDto,
  ): Promise<ResponseObject<MeetingMinutes>> {
    //check if mins already exists for this meeting
    const existingMins = await this.minutesRepo.findOne({
      where: { organisationId, meetingId: createDto.meetingId },
    });

    if (existingMins)
      throw new BadRequestException(
        'Minutes already exist for this meeting. Use update instead.',
      );

    const newMins = this.minutesRepo.create({
      ...createDto,
      organisationId,
      recordedBy: userId,
      status: eMINUTES_STATUS.DRAFT,
    });


    await this.cacheInvalidator.invalidate(CacheKeys.minuteBaseKey)


    return new ResponseObject({
      statusCode: HttpStatus.CREATED,
      message: 'Minutes created successfully.',
      data: await this.minutesRepo.save(newMins),
    });
  }

  //get minutes by id
  async findOne(
    organisationId: string,
    minutesId: string,
  ): Promise<MeetingMinutes> {
    const minutes = await this.minutesRepo.findOne({
      where: { minutesId, organisationId },
      relations: [
        'meeting',
        'recorder',
        'reviewer',
        'approver',
        'items',
        'items.author',
      ],
      order: {
        items: {
          orderIndex: 'ASC',
        },
      },
    });

    if (!minutes) throw new BadRequestException('Minutes not found');
    return minutes;
  }

  //find minutes by meeting id
  async findByMeeting(
    organisationId: string,
    meetingId: string,
  ): Promise<ResponseObject<MeetingMinutes>> {
    const minutes = await this.minutesRepo.findOne({
      where: { meetingId, organisationId },
      relations: [
        'meeting',
        'recorder',
        'reviewer',
        'approver',
        'items',
        'items.author',
      ],
      order: {
        items: {
          orderIndex: 'ASC',
        },
      },
    });

    if (!minutes)
      throw new BadRequestException('Minutes not found for this meeting');
    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Minutes found successfully.',
      data: minutes,
    });
  }

  async findAll(
    user: RequestWithUser,
    limit: number = 10,
    query: string = '',
    status: string = 'All',
    page: number = 1,
  ) {
    const skip = (page - 1) * limit;

    const queryBuilder = this.minutesRepo.createQueryBuilder('minutes');

    queryBuilder
      .leftJoinAndSelect('minutes.meeting', 'meeting')
      .leftJoinAndSelect('minutes.recorder', 'recorder')
      .leftJoinAndSelect('minutes.reviewer', 'reviewer')
      .leftJoinAndSelect('minutes.approver', 'approver');

    if (user.organisationId) {
      queryBuilder.where('minutes.organisationId = :organisationId', {
        organisationId: user.organisationId,
      });
    }

    if (query) {
      const searchFilter = new Brackets((qb) => {
        qb.where('minutes.title LIKE :query', {
          query: `%${query}%`,
        }).orWhere('minutes.summary LIKE :query', { query: `%${query}%` });
      });
      user.organisationId
        ? queryBuilder.andWhere(searchFilter)
        : queryBuilder.where(searchFilter);
    }

    if (status && status !== 'All') {
      queryBuilder.andWhere('minutes.status = :status', {
        status: status,
      });
    }

    queryBuilder.orderBy('minutes.createdAt', 'DESC').take(limit).skip(skip);

    const [data, total] = await queryBuilder.getManyAndCount();
    const totalPages = Math.ceil(total / limit);

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Meeting minutes retrieved successfully',
      data,
      pageInfo: {
        totalRecords: total,
        totalPages: totalPages,
        currentPage: page,
        isLast: page >= totalPages,
      },
    });
  }

  async updateMinutes(
    organisationId: string,
    minutesId: string,
    userId: string,
    updateDto: UpdateMinutesDto,
  ): Promise<ResponseObject<MeetingMinutes>> {
    const minutes = await this.findOne(organisationId, minutesId);

    //check if user can edit
    if (
      minutes?.recordedBy !== userId &&
      !minutes?.collaborators?.includes(userId)
    )
      throw new ForbiddenException(
        'You do not have permission to edit these minutes',
      );

    //cannot edit after approval
    if (
      minutes.status === eMINUTES_STATUS.APPROVED ||
      minutes.status === eMINUTES_STATUS.PUBLISHED
    )
      throw new ForbiddenException(
        'Approved or published minutes cannot be edited',
      );

    Object.assign(minutes, updateDto);
    minutes.lastEditedBy = userId;
    minutes.lastAutoSaveAt = new Date();

    await this.cacheInvalidator.invalidate(CacheKeys.minuteBaseKey)

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Minutes updated successfully',
      data: await this.minutesRepo.save(minutes),
    });
  }

  //add minute item
  async addMinuteItem(
    organisationId: string,
    minutesId: string,
    userId: string,
    createItemDto: CreateMinuteItemDto,
  ): Promise<ResponseObject<MinuteItem>> {
    const minutes = await this.findOne(organisationId, minutesId);

    //check if user can edit
    if (
      minutes.recordedBy !== userId &&
      !minutes.collaborators?.includes(userId)
    )
      throw new ForbiddenException('You do not have permission to add items');


    await this.cacheInvalidator.invalidate("minutes");
    

    const item = this.minuteItemRepo.create({
      ...createItemDto,
      minutesId,
      addedBy: userId,
    });

    const savedItem = await this.minuteItemRepo.save(item);

    //update auto-save timestamp
    await this.minutesRepo.update(minutesId, {
      lastAutoSaveAt: new Date(),
      lastEditedBy: userId,
    });

    return new ResponseObject({
      statusCode: HttpStatus.CREATED,
      message: 'Minutes added successfully',
      data: savedItem,
    });
  }

  //update minute item
  updateMinuteItem = async (
    organisationId: string,
    minutesId: string,
    itemId: string,
    userId: string,
    updateItemDto: UpdateMinuteItemDto,
  ): Promise<ResponseObject<MinuteItem>> => {
    const minutes = await this.findOne(organisationId, minutesId);

    // Check permissions
    if (
      minutes.recordedBy !== userId &&
      !minutes.collaborators?.includes(userId)
    )
      throw new ForbiddenException('You do not have permission to edit items');

    const item = await this.minuteItemRepo.findOne({
      where: { itemId, minutesId },
    });

    if (!item) throw new NotFoundException('minute item not found');

    //mark as edited if it was from transcript
    if (item.isFromTranscript) updateItemDto['wasEdited'] = true;

    Object.assign(item, updateItemDto);
    const updated = await this.minuteItemRepo.save(item);

    //update auto-save timestamp
    await this.minutesRepo.update(minutesId, {
      lastAutoSaveAt: new Date(),
      lastEditedBy: userId,
    });

    await this.cacheInvalidator.invalidate(CacheKeys.minuteBaseKey)


    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Minutes updated successfully',
      data: updated,
    });
  };

  //delete minute item
  deleteMinuteItem = async (
    organisationId: string,
    minutesId: string,
    itemId: string,
    userId: string,
  ): Promise<ResponseObject<void>> => {
    const minutes = await this.findOne(organisationId, minutesId);

    //check permissions
    if (
      minutes.recordedBy !== userId &&
      !minutes.collaborators?.includes(userId)
    )
      throw new ForbiddenException(
        'You do not have permission to delete items',
      );

    const result = await this.minuteItemRepo.delete({ itemId, minutesId });

    if (result.affected === 0)
      throw new NotFoundException('Minute item not found');

    await this.cacheInvalidator.invalidate(CacheKeys.minuteBaseKey)

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'success',
    });
  };

  //recorder minute items
  reorderItems = async (
    organisationId: string,
    minutesId: string,
    userId: string,
    itemOrders: { itemId: string; orderIndex: number }[],
  ): Promise<ResponseObject<void>> => {
    const minutes = await this.findOne(organisationId, minutesId);

    //check permissions
    if (
      minutes.recordedBy !== userId &&
      !minutes.collaborators?.includes(userId)
    )
      throw new ForbiddenException(
        'You do not have permission to reorder items',
      );

    //update all items
    const promises = itemOrders.map((item) =>
      this.minuteItemRepo.update(
        { itemId: item.itemId, minutesId },
        { orderIndex: item.orderIndex },
      ),
    );

    await Promise.all(promises);

    await this.cacheInvalidator.invalidate("minutes");

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'success',
    });
  };

  //submit mins for review
  submitForReview = async (
    minutesId: string,
    user: RequestWithUser,
    // submitDto: SubmitForReviewDto, why and where do we use this !!
  ): Promise<ResponseObject<MeetingMinutes>> => {
    const minutes = await this.findOne(user.organisationId, minutesId);

    if (minutes.recordedBy !== user.userId)
      throw new ForbiddenException(
        'Only the recorder can submit minutes for review',
      );

    if (
      minutes.status !== eMINUTES_STATUS.DRAFT &&
      minutes.status !== eMINUTES_STATUS.IN_PROGRESS
    )
      throw new BadRequestException(
        'Can only submit draft or in-progress minutes for review',
      );

    //save selected reviewers (if provided) << will check on this @WegenerSteven
    // if(submitDto?.reviewerIds?.length)
    //   minutes.reviewer = submitDto.reviewerIds;

    minutes.status = eMINUTES_STATUS.REVIEW;
    //TODO: Send notification to reviewers
    if (minutes?.reviewedBy) {
      await this.notificationsService.create(user, {
        title: 'Minutes Review Request',
        message: `You have been requested to review minutes for: ${minutes.title}`,
        category: NotificationCategory.SYSTEM,
        priority: NotificationPriority.NORMAL,
        recipientId: minutes.reviewedBy,
        senderId: user.userId,
        senderName: user.email,
        type: 'MINUTES_REVIEW',
        content: minutes.title,
        isRead: false,
        targetRoute: `/minutes/${minutes.minutesId}`,
      });
    }

    const reviewerData = await this.minutesRepo.findOne({
      where: { minutesId },
      relations: ['reviewer', 'reviewer.user', 'recorder'],
    });
    if (
      reviewerData?.reviewer &&
      Array.isArray(reviewerData.reviewer) &&
      reviewerData.reviewer.length
    ) {
      await this.emailService
        .sendMinutesReviewRequest(
          reviewerData.reviewer.map((r) => ({
            email: r.user.email,
            name: r.user.firstName,
          })),
          {
            meetingTitle: minutes.title,
            recorderName: reviewerData.recorder.firstName,
            minutesId,
          },
        )
        .catch((err) =>
          console.error('Failed to send minutes review request email', err),
        );
    }

    await this.cacheInvalidator.invalidate(CacheKeys.minuteBaseKey)

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'success',
      data: await this.minutesRepo.save(minutes),
    });
  };

  //approve or reject minutes
  async approveMinutes(
    organisationId: string,
    minutesId: string,
    userId: string,
    approveDto: ApproveMinutesDto,
  ): Promise<ResponseObject<MeetingMinutes>> {
    const minutes = await this.findOne(organisationId, minutesId);

    if (minutes.status !== eMINUTES_STATUS.REVIEW)
      throw new BadRequestException(
        'Can only approve minutes in review status',
      );

    if (approveDto.approved) {
      minutes.status = eMINUTES_STATUS.APPROVED;
      minutes.approvedBy = userId;
      minutes.approvedAt = new Date();
    } else {
      //rejected  - back to draft
      minutes.status = eMINUTES_STATUS.DRAFT;
      minutes.reviewedBy = userId;
      minutes.reviewedAt = new Date();
    }

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'success',
      data: await this.minutesRepo.save(minutes),
    });
  }

  //publish minutes
  async publishMinutes(
    user: RequestWithUser,
    minutesId: string,
    // userId: string,
  ): Promise<ResponseObject<MeetingMinutes>> {
    const minutes = await this.findOne(user.organisationId, minutesId);

    if (minutes.status !== eMINUTES_STATUS.APPROVED)
      throw new BadRequestException('Can only publish approved minutes');

    minutes.status = eMINUTES_STATUS.PUBLISHED;
    minutes.publishedAt = new Date();

    //TODO: Generate PDF/DOCX
    //TODO: send notifications to user who attended the meeting and those who are in the organization but not attended the meeting
    const meeting = await this.meetingRepo.findOne({
      where: { meetingId: minutes.meetingId },
      relations: ['attendees', 'attendees.user'],
    });

    if (meeting?.attendees?.length) {
      for (const attendee of meeting.attendees) {
        await this.notificationsService.create(user, {
          title: 'Minutes Published',
          message: `The minutes for meeting "${minutes.title}" are now available.`,
          category: NotificationCategory.SYSTEM,
          priority: NotificationPriority.NORMAL,
          recipientId: attendee.userId,
          senderId: user.userId,
          senderName: 'System',
          type: 'MINUTES_PUBLISHED',
          content: minutes.title,
          isRead: false,
          targetRoute: `/minutes/${minutes.minutesId}`,
        });
      }

      this.emailService
        .sendMinutesPublished(
          meeting.attendees.map((a) => ({
            email: a.user.email,
            name: a.user.firstName,
          })),
          {
            meetingTitle: minutes.title,
            date: minutes.publishedAt.toDateString(),
            minutesId,
          },
        )
        .catch((err) => console.error('Publishing email failed', err));
    }

    await this.cacheInvalidator.invalidate(CacheKeys.minuteBaseKey)

    return new ResponseObject({
      statusCode: HttpStatus.CREATED,
      message: 'success',
      data: await this.minutesRepo.save(minutes),
    });
  }

  //delete minutes
  async deleteMinutes(
    organisationId: string,
    minutesId: string,
    userId: string,
  ): Promise<ResponseObject<void>> {
    const minutes = await this.findOne(organisationId, minutesId);

    //only recorder or admin can delete
    if (minutes.recordedBy !== userId)
      throw new ForbiddenException('Only the recorder can delete minutes');

    //cannot delete published minutes
    if (minutes.status === eMINUTES_STATUS.PUBLISHED)
      throw new ForbiddenException('Cannot delete published minutes');

    await this.minutesRepo.delete(minutesId);

    await this.cacheInvalidator.invalidate(CacheKeys.minuteBaseKey)

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'success',
    });
  }
}
