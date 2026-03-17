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
import { eMEETING_STATUS } from 'src/common/enums/meeting.enum';
import { create } from 'node_modules/axios/index.cjs';
import { ResponseObject } from '../../common/api-response.model';

@Injectable()
export class MeetingsService {
  constructor(
    @InjectRepository(Meeting) private meetingRepo: Repository<Meeting>,
    @InjectRepository(MeetingAttendees)
    private attendeeRepo: Repository<MeetingAttendees>,
  ) {}
  async createMeeting(
    organisationId: string,
    createDto: CreateMeetingDto,
    creator: string,
  ): Promise<ResponseObject<Meeting>> {
    //1. validate time ordering
    const dateStr =
      typeof createDto.date === 'string'
        ? createDto.date.split('T')[0]
        : new Date(createDto.date).toISOString().split('T')[0];

    const start = new Date(`${dateStr}T${createDto.startTime}`);
    const end = new Date(`${dateStr}T${createDto.endTime}`);

    if (end <= start)
      throw new BadRequestException('End time must be after start time');

    if (start < new Date())
      throw new BadRequestException('Start time cannot be in the past');

    const meetingExists = await this.meetingRepo.findOne({
      where: {
        organisationId,
        title: createDto.title,
        scheduledDate: new Date(createDto.date),
      },
      withDeleted: false,
    });

    if (meetingExists) {
      throw new ConflictException(
        'A meeting with this title and exact time already exists',
      );
    }

    const newMeeting = this.meetingRepo.create({
      ...createDto,
      organisationId,
      creator: { userId: creator },
      scheduledDate: new Date(createDto.date),
      startTime: createDto.startTime,
      endTime: createDto.endTime,
    });

    return new ResponseObject({
      statusCode: HttpStatus.CREATED,
      message: 'Success',
      data: await this.meetingRepo.save(newMeeting),
    });
  }

  async findAllMeetings(
    organisationId: string,
    page = 1,
    limit = 10,
    query?: string,
  ): Promise<ResponseObject<Meeting[]>> {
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

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Meetings retrieved successfully',
      data,
      pageInfo: {
        totalRecords: total,
        totalPages: totalPages,
        currentPage: page,
        isLast: page >= totalPages,
      },
    });
  }

  async findOneMeeting(
    organisationId: string,
    meetingId: string,
  ): Promise<Meeting> {
    const meeting = await this.meetingRepo.findOne({
      where: { meetingId, organisationId },
      relations: ['creator', 'attendees', 'attendees.user'],
    });

    if (!meeting) throw new NotFoundException('Meeting not found');

    return meeting;
  }

  async updateMeeting(
    organisationId: string,
    meetingId: string,
    updateDto: UpdateMeetingDto,
    updatedBy: string,
  ): Promise<ResponseObject<Meeting>> {
    const meeting = await this.findOneMeeting(organisationId, meetingId);

    //prevent updating completed or cancelled meetings
    if (
      [eMEETING_STATUS.COMPLETED, eMEETING_STATUS.CANCELLED].includes(
        meeting.meetingStatus,
      )
    ) {
      throw new ForbiddenException(
        `Cannot update ${meeting.meetingStatus} meetings`,
      );
    }

    //validate time if being updated
    if (updateDto.startTime || updateDto.endTime) {
      const dateToUse = updateDto.date || meeting.startTime;
      const dateStr =
        typeof dateToUse === 'string'
          ? dateToUse.split('T')[0]
          : new Date(dateToUse).toISOString().split('T')[0];

      const start = new Date(
        `${dateStr}T${updateDto.startTime || meeting.startTime}`,
      );
      const end = new Date(
        `${dateStr}T${updateDto.endTime || meeting.endTime}`,
      );

      if (end <= start) {
        throw new BadRequestException('End time must be after start time');
      }
    }

    //check if there are fields to update
    const fieldsToUpdate = Object.keys(updateDto).filter(
      (key) => updateDto[key] !== undefined,
    );

    if (fieldsToUpdate.length === 0) {
      throw new BadRequestException('No fields provided for update');
    }
    Object.assign(meeting, updateDto, { updatedBy: { userId: updatedBy } });
    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Updated successfully',
      data: await this.meetingRepo.save(meeting),
    });
  }

  async cancelMeeting(
    organisationId: string,
    meetingId: string,
    // userId: string
  ): Promise<ResponseObject<Meeting>> {
    const meeting = await this.findOneMeeting(organisationId, meetingId);

    if (meeting.meetingStatus === eMEETING_STATUS.COMPLETED)
      throw new ForbiddenException('Cannot cancel completed meetings');

    if (meeting.meetingStatus === eMEETING_STATUS.CANCELLED)
      throw new BadRequestException('Meeting is already cancelled');

    meeting.meetingStatus = eMEETING_STATUS.CANCELLED;
    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Meeting cancelled',
      data: await this.meetingRepo.save(meeting),
    });
  }

  async startMeeting(
    organisationId: string,
    meetingId: string,
  ): Promise<ResponseObject<Meeting>> {
    const meeting = await this.findOneMeeting(organisationId, meetingId);

    if (meeting.meetingStatus !== eMEETING_STATUS.SCHEDULED)
      throw new BadRequestException('only scheduled meetings can be started');

    meeting.meetingStatus = eMEETING_STATUS.INPROGRESS;
    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Meeting started',
      data: await this.meetingRepo.save(meeting),
    });
  }

  async completeMeeting(
    organisationId: string,
    meetingId: string,
  ): Promise<ResponseObject<Meeting>> {
    const meeting = await this.findOneMeeting(organisationId, meetingId);

    if (meeting.meetingStatus !== eMEETING_STATUS.INPROGRESS)
      throw new BadRequestException(
        'only in-progress meetings can be completed',
      );

    meeting.meetingStatus = eMEETING_STATUS.COMPLETED;
    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Meeting completed successfully',
      data: await this.meetingRepo.save(meeting),
    });
  }

  // async removeMeeting(organisationId: string, meetingId: string): Promise<void> {
  //   const meeting = await this.findOne(organisationId, meetingId);
  //   await this.meetingRepo.softRemove(meeting);
  // }

  async deleteMeeting(
    organisationId: string,
    meetingId: string,
  ): Promise<ResponseObject<void>> {
    const meeting = await this.findOneMeeting(organisationId, meetingId);

    //only allow deletion of scheduled meetings
    if (meeting.meetingStatus !== eMEETING_STATUS.SCHEDULED)
      throw new ForbiddenException(
        'Only scheduled meetings can be deleted. cancel instead.',
      );

    await this.meetingRepo.delete(meetingId);
    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Meeting deleted successfully',
    });
  }
}
