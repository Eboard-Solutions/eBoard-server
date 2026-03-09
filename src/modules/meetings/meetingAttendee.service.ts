import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Meeting, MeetingAttendees } from './entities';
import { FindOptionsWhere, Not, Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { AddAttendeeDto } from './dto/add-attendance.dto';
import {
  eATTENDANCE_STATUS,
  eMEETING_STATUS,
} from 'src/common/enums/meeting.enum';
import { RsvpDto } from './dto';
import { EmailService } from '../email/email.service';

@Injectable()
export class MeetingAttendeeService {
  constructor(
    @InjectRepository(MeetingAttendees)
    private attendeeRepo: Repository<MeetingAttendees>,
    @InjectRepository(Meeting) private meetingRepo: Repository<Meeting>,
    @InjectRepository(User) private userRepo: Repository<User>,
    private readonly emailService: EmailService,
  ) {}
  //add attendees to meeting (Admin/secretary function)
  async addAttendees(
    organisationId: string,
    meetingId: string,
    addDto: AddAttendeeDto,
  ): Promise<MeetingAttendees[]> {
    const meeting = await this.meetingRepo.findOne({
      where: { meetingId, organisationId },
      relations: ['creator'],
    });

    if (!meeting) throw new NotFoundException('Meeting not found');

    //check if meeting is not completed or cancelled
    if (
      [eMEETING_STATUS.COMPLETED, eMEETING_STATUS.CANCELLED].includes(
        meeting.meetingStatus,
      )
    )
      throw new BadRequestException(
        'Cannot add attendees to completed or cancelled meetings',
      );

    //verify all users exist and belong to the organization
    const users = await this.userRepo.find({
      where: addDto.userIds.map((userId) => ({ userId, organisationId })),
    });

    if (users.length !== addDto.userIds.length)
      throw new BadRequestException(
        'Some users not found or not in organisation',
      );

    const attendees: MeetingAttendees[] = [];

    for (const userId of addDto.userIds) {
      //check if already added
      const existing = await this.attendeeRepo.findOne({
        where: { meetingId, userId, organisationId },
      });

      if (existing) {
        continue; //skip if already added
      }

      const attendee = this.attendeeRepo.create({
        meetingId,
        userId,
        organisationId,
        attendanceStatus: eATTENDANCE_STATUS.INVITED,
      });

      const saved = await this.attendeeRepo.save(attendee);
      attendees.push(saved);
    }

    //TODO: Send invitation notifications
    //1. email
    const attendeeUsers = await this.userRepo.findByIds(addDto.userIds);
    this.emailService
      .sendMeetingInvitation(
        attendeeUsers.map((u) => ({
          email: u.email,
          name: u.firstName,
        })),
        {
          meetingTitle: meeting.title,
          date: new Date(meeting.startTime).toLocaleDateString(),
          time: new Date(meeting.startTime).toLocaleTimeString(),
          location: meeting.location || 'virtual',
          organizer: `${meeting.creator.firstName} ${meeting.creator.lastName}`,
          meetingLink: meeting.onlineMeetingLink,
          rsvpLink: meeting.rsvpLink || meeting.meetingId, //use meetingId as fallback for rsvpLink
        },
      )
      .catch((err) => {
        console.error('Failed to send meeting invitations', err);
      });

    return attendees;
  }

  //Remove attendee from meeting
  async removeAttendee(
    organisationId: string,
    userId: string,
    meetingId: string,
  ): Promise<void> {
    //check if meeting exist
    const meeting = await this.meetingRepo.findOne({
      where: { organisationId, meetingId },
    });

    if (!meeting) throw new NotFoundException('Meeting not found');

    //check meeting status
    if (meeting.meetingStatus === eMEETING_STATUS.COMPLETED)
      throw new BadRequestException(
        'Cannot remove user if meeting is complete',
      );

    //find attendee
    const attendee = await this.attendeeRepo.findOne({
      where: { userId, meetingId, organisationId },
    });

    if (!attendee) throw new NotFoundException('attendee not found');

    //else remove attendee
    await this.attendeeRepo.remove(attendee);
  }

  //update RSVP status
  async updateRSVP(
    organisationId: string,
    meetingId: string,
    userId: string,
    rsvpDto: RsvpDto,
  ): Promise<MeetingAttendees> {
    const attendee = await this.attendeeRepo.findOne({
      where: { organisationId, meetingId, userId },
    });

    if (!attendee) throw new NotFoundException('user not invited');

    const meeting = await this.meetingRepo.findOne({
      where: { organisationId, meetingId },
    });

    if (!meeting) throw new NotFoundException('meeting not found');

    if (meeting.meetingStatus !== eMEETING_STATUS.SCHEDULED)
      throw new BadRequestException(
        'Cannot update RSVP for meetings that are not scheduled',
      );

    attendee.attendanceStatus = rsvpDto.status;

    return await this.attendeeRepo.save(attendee);
  }

  //get all attendees for a meeting
  async getAttendees(
    organisationId: string,
    meetingId: string,
  ): Promise<MeetingAttendees[]> {
    return await this.attendeeRepo.find({
      where: { organisationId, meetingId },
      relations: ['users'],
      order: { checkedInAt: 'ASC' },
    });
  }
  //get attendee statistics
  async getAttendeeStats(
    organisationId: string,
    meetingId: string,
  ): Promise<{
    total: number;
    accepted: number;
    declined: number;
    tentative: number;
    attended: number;
    absent: number;
    invited: number;
  }> {
    const attendee = await this.attendeeRepo.find({
      where: { meetingId, organisationId },
    });

    return {
      total: attendee.length,
      accepted: attendee.filter(
        (a) => a.attendanceStatus === eATTENDANCE_STATUS.ACCEPTED,
      ).length,
      declined: attendee.filter(
        (a) => a.attendanceStatus === eATTENDANCE_STATUS.DECLINED,
      ).length,
      tentative: attendee.filter(
        (a) => a.attendanceStatus === eATTENDANCE_STATUS.TENTATIVE,
      ).length,
      invited: attendee.filter(
        (a) => a.attendanceStatus === eATTENDANCE_STATUS.INVITED,
      ).length,
      attended: attendee.filter(
        (a) => a.attendanceStatus === eATTENDANCE_STATUS.ATTENDED,
      ).length,
      absent: attendee.filter(
        (a) => a.attendanceStatus === eATTENDANCE_STATUS.ABSENT,
      ).length,
    };
  }

  //get user's upcoming meetings
  async getUserMeetings(
    organisationId: string,
    userId: string,
    includeDeclined = false,
  ): Promise<MeetingAttendees[]> {
    const where: FindOptionsWhere<MeetingAttendees> = {
      userId,
      organisationId,
    };

    if (!includeDeclined) {
      where.attendanceStatus = Not(eATTENDANCE_STATUS.DECLINED);
    }

    return await this.attendeeRepo.find({
      where,
      relations: ['meeting'],
      order: { meeting: { startTime: 'ASC' } },
    });
  }
}
