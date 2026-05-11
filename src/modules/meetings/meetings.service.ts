import {
  Injectable,
  ConflictException,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  HttpStatus,
} from '@nestjs/common';
import { CreateMeetingDto } from './dto/create-meeting.dto';
import { UpdateMeetingDto } from './dto/update-meeting.dto';
import { Meeting } from './entities/meeting.entity';
import { Brackets, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { MeetingAttendees } from './entities';
import { eMEETING_FORMAT, eMEETING_STATUS } from '../../common/enums/meeting.enum';
import { ResponseObject } from '../../common/api-response.model';
import { plainToInstance } from 'class-transformer';
import { MeetingListResponseDto, MeetingResponseDto } from './dto';
import { User } from '../users/entities/user.entity';
import { ConfigService } from '@nestjs/config/dist/config.service';
import { MeetingAttendeeService } from './meetingAttendee.service';
import { CheckInService } from './checkIn.service';
import { buildFrontendUrl } from '../../common/helper/url.helper';

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Extract just the time portion "HH:mm:ss" from whatever the client sends.
 * Frontend sends full ISO strings like "2026-03-25T08:15:00" but PostgreSQL
 * `time` columns only accept "HH:mm" or "HH:mm:ss".
 */
function extractTime(value: string): string {
  if (!value) return value;
  if (value.includes('T')) return value.split('T')[1].slice(0, 8);
  return value;
}

/**
 * Extract just the date portion "YYYY-MM-DD" from any ISO string.
 */
function extractDate(value: string): string {
  if (!value) return value;
  return value.split('T')[0];
}

@Injectable()
export class MeetingsService {
  constructor(
    @InjectRepository(Meeting) private meetingRepo: Repository<Meeting>,
    @InjectRepository(MeetingAttendees) private attendeeRepo: Repository<MeetingAttendees>,
    @InjectRepository(User) private userRepo: Repository<User>,
    private readonly MeetingAttendeeService: MeetingAttendeeService,
    private readonly CheckInService: CheckInService,
  ) { }

  async createMeeting(
    organisationId: string,
    createDto: CreateMeetingDto,
    creator: string,
  ): Promise<ResponseObject<Meeting>> {
    const dateStr = extractDate(
      typeof createDto.date === 'string'
        ? createDto.date
        : new Date(createDto.date).toISOString(),
    );

    const startTimeStr = extractTime(createDto.startTime);
    const endTimeStr = extractTime(createDto.endTime);

    const start = new Date(`${dateStr}T${startTimeStr}`);
    const end = new Date(`${dateStr}T${endTimeStr}`);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new BadRequestException(
        'Invalid date or time format.',
      );
    }

    if (end <= start) {
      throw new BadRequestException('End time must be after start time');
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (start < today) {
      throw new BadRequestException('Meeting date cannot be in the past');
    }

    const meetingExists = await this.meetingRepo.findOne({
      where: {
        organisationId,
        title: createDto.title,
        scheduledDate: new Date(dateStr),
      },
      withDeleted: false,
    });

    if (meetingExists) {
      throw new ConflictException(
        'A meeting with this title already exists on this date',
      );
    }

    const newMeeting = this.meetingRepo.create({
      ...createDto,
      organisationId,
      creator: { userId: creator },
      scheduledDate: new Date(dateStr),
      startTime: startTimeStr,
      endTime: endTimeStr,
    });

    let savedMeeting = await this.meetingRepo.save(newMeeting);

    const isVirtual = [eMEETING_FORMAT.ONLINE, eMEETING_FORMAT.HYBRID,].includes(savedMeeting.meetingFormat);

    let needsUpdate = false;

    if (!savedMeeting.rsvpLink) {
      savedMeeting.rsvpLink = buildFrontendUrl(
        `/meetings/${savedMeeting.meetingId}/rsvp`,
      );
      needsUpdate = true;
    }

    if (isVirtual && !savedMeeting.onlineMeetingLink) {
      savedMeeting.onlineMeetingLink = buildFrontendUrl(
        `/meetings/${savedMeeting.meetingId}/join`,
      );
      needsUpdate = true;
    }

    if (isVirtual && !savedMeeting.checkInCode) {
      const { checkInCode } = await this.CheckInService.generateCheckInCode(
        organisationId,
        savedMeeting.meetingId,
      );

      savedMeeting.checkInCode = checkInCode;
    }

    if (needsUpdate) {
      savedMeeting = await this.meetingRepo.save(savedMeeting);
    }

    if (createDto.attendeeIds?.length) {
      const creatorUser = await this.userRepo.findOne({
        where: { userId: creator, organisationId },
        select: ['userId', 'email', 'role'],
      });

      if (creatorUser) {
        await this.MeetingAttendeeService.addAttendees({
          userId: creatorUser.userId,
          email: creatorUser.email,
          organisationId,
          role: creatorUser.role,
        },
          savedMeeting.meetingId,
          { userIds: createDto.attendeeIds },
        );
      }
    }


    return new ResponseObject({
      statusCode: HttpStatus.CREATED,
      message: 'Meeting created successfully',
      data: savedMeeting,
    });
  }

  async findAllMeetings(
    organisationId: string,
    page = 1,
    limit = 10,
    query?: string,
  ): Promise<ResponseObject<MeetingListResponseDto[]>> {
    const skip = (page - 1) * limit;

    const queryBuilder = this.meetingRepo.createQueryBuilder('meeting');

    queryBuilder
      .leftJoinAndSelect('meeting.creator', 'creator')
      .leftJoinAndSelect('meeting.attendees', 'attendees')
      .where('meeting.organisationId = :organisationId', { organisationId });

    if (query) {
      queryBuilder.andWhere(
        new Brackets((qb) => {
          qb.where('meeting.title LIKE :query', {
            query: `%${query}%`,
          }).orWhere('meeting.description LIKE :query', {
            query: `%${query}%`,
          });
        }),
      );
    }

    queryBuilder
      .orderBy('meeting.scheduledDate', 'DESC')
      .addOrderBy('meeting.startTime', 'DESC')
      .take(limit)
      .skip(skip);

    const [data, total] = await queryBuilder.getManyAndCount();
    const totalPages = Math.ceil(total / limit);

    const meetingDtos = plainToInstance(MeetingListResponseDto, data, {
      excludeExtraneousValues: true,
    })

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Meetings retrieved successfully',
      data: meetingDtos,
      pageInfo: {
        totalRecords: total,
        totalPages,
        currentPage: page,
        isLast: page >= totalPages,
      },
    });
  }

  async findOneMeeting(
    organisationId: string,
    meetingId: string,
  ): Promise<MeetingResponseDto> {
    const meeting = await this.meetingRepo.findOne({
      where: { meetingId, organisationId },
      relations: ['creator', 'attendees', 'attendees.user'],
    });

    if (!meeting) throw new NotFoundException('Meeting not found');

    return plainToInstance(MeetingResponseDto, meeting, {
      excludeExtraneousValues: true,
    });
  }

  async updateMeeting(
    organisationId: string,
    meetingId: string,
    updateDto: UpdateMeetingDto,
    updatedBy: string,
  ): Promise<ResponseObject<MeetingResponseDto>> {
    const meeting = await this.meetingRepo.findOne({
      where: { meetingId, organisationId },
      relations: ['creator', 'attendees', 'attendees.user']
    });

    if (!meeting) throw new NotFoundException('Meeting not found');

    if (
      [eMEETING_STATUS.COMPLETED, eMEETING_STATUS.CANCELLED].includes(
        meeting.meetingStatus as eMEETING_STATUS,
      )
    ) {
      throw new ForbiddenException(
        `Cannot update ${meeting.meetingStatus} meetings`,
      );
    }

    // Normalise date and time fields from the DTO
    const normalisedUpdate: UpdateMeetingDto = { ...updateDto };

    if (normalisedUpdate.startTime) {
      normalisedUpdate.startTime = extractTime(normalisedUpdate.startTime);
    }
    if (normalisedUpdate.endTime) {
      normalisedUpdate.endTime = extractTime(normalisedUpdate.endTime);
    }
    if (normalisedUpdate.date) {
      normalisedUpdate.date = extractDate(normalisedUpdate.date);
    }

    // Validate time ordering when start or end time is being updated
    if (normalisedUpdate.startTime || normalisedUpdate.endTime) {
      // FIX: resolve the date from the DTO first, then fall back to the
      // stored scheduledDate — never use startTime/endTime as the date source
      const dateSource = normalisedUpdate.date
        ? normalisedUpdate.date
        : extractDate(new Date(meeting.scheduledDate).toISOString());

      if (!dateSource) {
        throw new BadRequestException(
          'Cannot validate times: meeting date is missing',
        );
      }

      const newStartTime = normalisedUpdate.startTime ?? meeting.startTime;
      const newEndTime = normalisedUpdate.endTime ?? meeting.endTime;

      const start = new Date(`${dateSource}T${newStartTime}`);
      const end = new Date(`${dateSource}T${newEndTime}`);

      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        throw new BadRequestException('Invalid time format provided');
      }

      if (end <= start) {
        throw new BadRequestException('End time must be after start time');
      }
    }

    const fieldsToUpdate = Object.keys(updateDto).filter(
      (key) => (updateDto as any)[key] !== undefined,
    );

    if (fieldsToUpdate.length === 0) {
      throw new BadRequestException('No fields provided for update');
    }

    // Apply scalar fields from the DTO onto the entity
    Object.assign(meeting, normalisedUpdate, {
      updatedBy: { userId: updatedBy },
    });

    // FIX: Object.assign copies `date` from the DTO but the entity column
    // is `scheduledDate`. So even after assign, scheduledDate never changes.
    // Explicitly update scheduledDate when a new date is provided.
    if (normalisedUpdate.date) {
      meeting.scheduledDate = new Date(normalisedUpdate.date);
    }

    const savedMeeting = await this.meetingRepo.save(meeting);
    const meetingDto = plainToInstance(MeetingResponseDto, savedMeeting, {
      excludeExtraneousValues: true,
    });

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Updated successfully',
      data: meetingDto,
    });
  }

  async cancelMeeting(
    organisationId: string,
    meetingId: string,
  ): Promise<ResponseObject<MeetingResponseDto>> {
    const meeting = await this.meetingRepo.findOne({
      where: { meetingId, organisationId },
      relations: ['creator', 'attendees', 'attendees.user']
    });

    if (!meeting) throw new NotFoundException('Meeting not found');

    if (meeting.meetingStatus === eMEETING_STATUS.COMPLETED)
      throw new ForbiddenException('Cannot cancel completed meetings');

    if (meeting.meetingStatus === eMEETING_STATUS.CANCELLED)
      throw new BadRequestException('Meeting is already cancelled');

    meeting.meetingStatus = eMEETING_STATUS.CANCELLED;

    const savedMeeting = await this.meetingRepo.save(meeting);
    const meetingDto = plainToInstance(MeetingResponseDto, savedMeeting, {
      excludeExtraneousValues: true,
    });

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Meeting cancelled',
      data: meetingDto,
    });
  }

  async startMeeting(
    organisationId: string,
    meetingId: string,
  ): Promise<ResponseObject<MeetingResponseDto>> {
    const meeting = await this.meetingRepo.findOne({
      where: { organisationId, meetingId },
      relations: ['creator', 'attendees', 'attendees.user'],
    });

    if (!meeting) throw new NotFoundException('Meeting not found');

    if (meeting.meetingStatus !== eMEETING_STATUS.SCHEDULED)
      throw new BadRequestException('Only scheduled meetings can be started');

    meeting.meetingStatus = eMEETING_STATUS.INPROGRESS;
    meeting.actualStartTime = new Date();

    const savedMeeting = await this.meetingRepo.save(meeting);
    const meetingDto = plainToInstance(MeetingResponseDto, savedMeeting, {
      excludeExtraneousValues: true,
    });

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Meeting started',
      data: meetingDto,
    });
  }

  async completeMeeting(
    organisationId: string,
    meetingId: string,
  ): Promise<ResponseObject<MeetingResponseDto>> {
    const meeting = await this.meetingRepo.findOne({
      where: { meetingId, organisationId },
      relations: ['creator', 'attendees', 'attendees.user']
    });

    if (!meeting) throw new NotFoundException('meeting not found');

    if (meeting.meetingStatus !== eMEETING_STATUS.INPROGRESS)
      throw new BadRequestException(
        'Only in-progress meetings can be completed',
      );

    meeting.meetingStatus = eMEETING_STATUS.COMPLETED;
    meeting.actualEndTime = new Date();

    const savedMeeting = await this.meetingRepo.save(meeting);
    const meetingDto = plainToInstance(MeetingResponseDto, savedMeeting, {
      excludeExtraneousValues: true,
    })

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Meeting completed successfully',
      data: meetingDto,
    });
  }

  async deleteMeeting(
    organisationId: string,
    meetingId: string,
  ): Promise<ResponseObject<void>> {
    const meeting = await this.findOneMeeting(organisationId, meetingId);

    if (meeting.meetingStatus !== eMEETING_STATUS.SCHEDULED)
      throw new ForbiddenException(
        'Only scheduled meetings can be deleted. Cancel it instead.',
      );

    await this.meetingRepo.delete(meetingId);
    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Meeting deleted successfully',
    });
  }
}