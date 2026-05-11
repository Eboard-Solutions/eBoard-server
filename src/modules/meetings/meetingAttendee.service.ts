import {
  BadRequestException,
  HttpStatus,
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
} from '../../common/enums/meeting.enum';
import { RsvpDto } from './dto';
import { EmailService } from '../email/email.service';
import { ResponseObject } from '../../common/api-response.model';
import { NotificationsService } from '../notifications/notifications.service';
import { RequestWithUser } from '../auth/decorators/get-user.decorator';
import { NotificationPriority } from '../../common/enums/notification-priority.enum';
import { NotificationCategory } from '../../common/enums/notification-category.enum';

@Injectable()
export class MeetingAttendeeService {
  constructor(
    @InjectRepository(MeetingAttendees)
    private attendeeRepo: Repository<MeetingAttendees>,
    @InjectRepository(Meeting) private meetingRepo: Repository<Meeting>,
    @InjectRepository(User) private userRepo: Repository<User>,
    private readonly emailService: EmailService,
    private readonly notificationsService: NotificationsService,
  ) { }
  //add attendees to meeting (Admin/secretary function)
  async addAttendees(
    user: RequestWithUser,
    meetingId: string,
    addDto: AddAttendeeDto,
  ): Promise<ResponseObject<MeetingAttendees[]>> {
    const meeting = await this.meetingRepo.findOne({
      where: { meetingId, organisationId: user.organisationId },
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
      where: addDto.userIds.map((userId) => ({
        userId,
        organisationId: user.organisationId,
      })),
    });

    if (users.length !== addDto.userIds.length)
      throw new BadRequestException(
        'Some users not found or not in organisation',
      );

    const attendees: MeetingAttendees[] = [];

    for (const userId of addDto.userIds) {
      //check if already added
      const existing = await this.attendeeRepo.findOne({
        where: { meetingId, userId, organisationId: user.organisationId },
      });

      if (existing) {
        continue; //skip if already added
      }

      const attendee = this.attendeeRepo.create({
        meetingId,
        userId,
        organisationId: user.organisationId,
        attendanceStatus: eATTENDANCE_STATUS.INVITED,
      });

      const saved = await this.attendeeRepo.save(attendee);
      attendees.push(saved);
    }

    const meetingDate = meeting.scheduledDate ? new Date(meeting.scheduledDate).toLocaleDateString() : '';
    const meetingTime = typeof meeting.startTime === 'string' ? meeting.startTime : new Date(meeting.startTime).toLocaleDateString();

    const attendeeUsers = users;

    if (!attendeeUsers.length) {
      console.error('[addAttendees] No attendees foound for invite');
    }

    //TODO: Send invitation notifications
    for (const invited of attendeeUsers) {
      await this.notificationsService.create(user, {
        title: 'New Meeting Invitation',
        message: `You have been invited to: ${meeting.title}`,
        category: NotificationCategory.SYSTEM,
        priority: NotificationPriority.NORMAL,
        recipientId: invited.userId,
        senderId: user.userId,
        senderName: user.email,
        type: 'MEETING_INVITATION',
        content: meeting.title,
        isRead: false,
        targetRoute: `/meetings/${meetingId}`,
      });
    }
    /** email invitation */
    try {
      await this.emailService
        .sendMeetingInvitation(
          attendeeUsers.map((u) => ({
            email: u.email,
            name: u.firstName,
          })),
          {
            meetingTitle: meeting.title,
            date: meetingDate,
            time: meetingTime,
            location: meeting.location || 'virtual',
            organizer: `${meeting.creator.firstName} ${meeting.creator.lastName}`,
            meetingLink: meeting.onlineMeetingLink,
            rsvpLink: meeting.rsvpLink || meeting.meetingId, //use meetingId as fallback for rsvpLink
            checkInCode: meeting.checkInCode,
          },
        )
    } catch (err) {
      console.error('Failed to send meeting invitations', err);
    };

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'success',
      data: attendees,
    });

  }

  //Remove attendee from meeting
  async removeAttendee(
    organisationId: string,
    userId: string,
    meetingId: string,
  ): Promise<ResponseObject<void>> {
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
    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'success',
    });
  }

  //update RSVP status
  async updateRSVP(
    organisationId: string,
    meetingId: string,
    userId: string,
    rsvpDto: RsvpDto,
  ): Promise<ResponseObject<MeetingAttendees>> {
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

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'success',
      data: await this.attendeeRepo.save(attendee),
    });
  }

  //get all attendees for a meeting
  async getAttendees(
    organisationId: string,
    meetingId: string,
  ): Promise<ResponseObject<MeetingAttendees[]>> {
    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'success',
      data: await this.attendeeRepo.find({
        where: { organisationId, meetingId },
        relations: ['users'],
        order: { checkedInAt: 'ASC' },
      }),
    });
  }
  //get attendee statistics
  async getAttendeeStats(
    organisationId: string,
    meetingId: string,
  ): Promise<
    ResponseObject<{
      total: number;
      accepted: number;
      declined: number;
      tentative: number;
      attended: number;
      absent: number;
      invited: number;
    }>
  > {
    const attendee = await this.attendeeRepo.find({
      where: { meetingId, organisationId },
    });

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: `success`,
      data: {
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
      },
    });
  }

  //get user's upcoming meetings
  async getUserMeetings(
    organisationId: string,
    userId: string,
    includeDeclined = false,
  ): Promise<ResponseObject<MeetingAttendees[]>> {
    const where: FindOptionsWhere<MeetingAttendees> = {
      userId,
      organisationId,
    };

    if (!includeDeclined) {
      where.attendanceStatus = Not(eATTENDANCE_STATUS.DECLINED);
    }

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: `success`,
      data: await this.attendeeRepo.find({
        where,
        relations: ['meeting'],
        order: { meeting: { startTime: 'ASC' } },
      }),
    });
  }
}
