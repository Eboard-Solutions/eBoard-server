import {
  Injectable,
  ConflictException,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { CreateMeetingDto } from './dto/create-meeting.dto';
import { UpdateMeetingDto } from './dto/update-meeting.dto';
import { Meeting } from './entities/meeting.entity';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { MeetingAttendees } from './entities';
import { eMEETING_STATUS } from 'src/common/enums/meeting.enum';
import { CreateMinutesDto } from './dto/meeting-minutes.dto';
import { UpdateMinutesDto } from './dto/meeting-minutes.dto';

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
  ): Promise<Meeting> {
    //1. validate time ordering
    const start = new Date(createDto.startTime);
    const end = new Date(createDto.endTime);

    if (end <= start)
      throw new BadRequestException('End time must be after start time');

    if (start < new Date())
      throw new BadRequestException('Start time cannot be in the past');

    const meetingExists = await this.meetingRepo.findOne({
      where: {
        organisationId,
        title: createDto.title,
        startTime: createDto.startTime,
        endTime: createDto.endTime,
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
    });

    return this.meetingRepo.save(newMeeting);
  }

  async findAllMeetings(
    organisationId: string,
    page = 1,
    limit = 10,
  ): Promise<{ data: Meeting[]; meta: any }> {
    const [data, total] = await this.meetingRepo.findAndCount({
      where: { organisationId },
      relations: ['creator', 'attendees'],
      skip: (page - 1) * limit,
      take: limit,
      order: { scheduledDate: 'DESC', startTime: 'DESC' },
    });

    return {
      data,
      meta: {
        total,
        limit,
        page,
        totalPages: Math.ceil(total / limit),
      },
    };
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
  ): Promise<Meeting> {
    const meeting = await this.findOne(organisationId, meetingId);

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
      const start = new Date(updateDto.startTime || meeting.startTime);
      const end = new Date(updateDto.endTime || meeting.endTime);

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
    return this.meetingRepo.save(meeting);
  }

  async cancelMeeting(
    organisationId: string,
    meetingId: string,
    // userId: string
  ): Promise<Meeting> {
    const meeting = await this.findOne(organisationId, meetingId);

    if (meeting.meetingStatus === eMEETING_STATUS.COMPLETED)
      throw new ForbiddenException('Cannot cancel completed meetings');

    if (meeting.meetingStatus === eMEETING_STATUS.CANCELLED)
      throw new BadRequestException('Meeting is already cancelled');

    meeting.meetingStatus = eMEETING_STATUS.CANCELLED;
    return this.meetingRepo.save(meeting);
  }

  async startMeeting(
    organisationId: string,
    meetingId: string,
  ): Promise<Meeting> {
    const meeting = await this.findOne(organisationId, meetingId);

    if (meeting.meetingStatus !== eMEETING_STATUS.SCHEDULED)
      throw new BadRequestException('only scheduled meetings can be started');

    meeting.meetingStatus = eMEETING_STATUS.INPROGRESS;
    return this.meetingRepo.save(meeting);
  }

  async completeMeeting(
    organisationId: string,
    meetingId: string,
  ): Promise<Meeting> {
    const meeting = await this.findOne(organisationId, meetingId);

    if (meeting.meetingStatus !== eMEETING_STATUS.INPROGRESS)
      throw new BadRequestException(
        'only in-progress meetings can be completed',
      );

    meeting.meetingStatus = eMEETING_STATUS.COMPLETED;
    return this.meetingRepo.save(meeting);
  }

  // async removeMeeting(organisationId: string, meetingId: string): Promise<void> {
  //   const meeting = await this.findOne(organisationId, meetingId);
  //   await this.meetingRepo.softRemove(meeting);
  // }

  async deleteMeeting(
    organisationId: string,
    meetingId: string,
  ): Promise<void> {
    const meeting = await this.findOne(organisationId, meetingId);

    //only allow deletion of scheduled meetings
    if (meeting.meetingStatus !== eMEETING_STATUS.SCHEDULED)
      throw new ForbiddenException(
        'Only scheduled meetings can be deleted. cancel instead.',
      );

    await this.meetingRepo.delete(meetingId);
  }

  //-------------minutes management----------
  async addMinutes(
    organisationId: string,
    meetingId: string,
    dto: CreateMinutesDto,
    secretaryId: string,
  ): Promise<Meeting> {
    const meeting = await this.findOneMeeting(organisationId, meetingId);

    //store minutes in a JSON column or create separate minutes entity
    (meeting as any).minutes = {
      content: dto.content,
      summary: dto.summary,
      recordedAt: new Date(),
    };

    return this.meetingRepo.save(meeting);
  }

  async updateMinutes(
    organisationId: string,
    meetingId: string,
    dto: UpdateMinutesDto,
    secretaryId: string,
  ): Promise<Meeting> {
    const meeting = await this.findOneMeeting(organisationId, meetingId);

    if (!(meeting as any).minutes) {
      throw new NotFoundException('No minutes found for this meeting');
    }

    (meeting as any).minutes = {
      ...(meeting as any).minutes,
      content: dto.content,
      summary: dto.summary,
      updatedBy: secretaryId,
      updatedAt: new Date(),
    };

    return this.meetingRepo.save(meeting);
  }
}
