import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Meeting, MeetingAttendees } from './entities/index';
import { Repository } from 'typeorm/repository/Repository.js';
import {
  eATTENDANCE_STATUS,
  eMEETING_STATUS,
  eCHECK_IN_METHOD,
} from 'src/common/enums/meeting.enum';
import { CheckInDto } from './dto/index';

@Injectable()
export class CheckInService {
  constructor(
    @InjectRepository(Meeting)
    private meetingRepo: Repository<Meeting>,
    @InjectRepository(MeetingAttendees)
    private attendeeRepo: Repository<MeetingAttendees>,
  ) {}

  //generate check-in code for a meeting
  async generateCheckInCode(
    organisationId: string,
    meetingId: string,
  ): Promise<{ checkInCode: string }> {
    const meeting = await this.meetingRepo.findOne({
      where: { meetingId, organisationId },
    });

    if (!meeting) throw new NotFoundException('Meeting not found');

    //generate 6-digit PIN
    const checkInCode = Math.floor(100000 + Math.random() * 900000).toString();

    meeting.checkInCode = checkInCode;
    await this.meetingRepo.save(meeting);

    return { checkInCode };
  }

  //check-in attendee to meeting
  async checkIn(
    organisationId: string,
    userId: string,
    checkInDto: CheckInDto,
  ): Promise<MeetingAttendees> {
    const meeting = await this.meetingRepo.findOne({
      where: {
        meetingId: checkInDto.meetingId,
        organisationId,
      },
    });

    if (!meeting) {
      throw new NotFoundException('Meeting not found');
    }

    // Check if meeting has started
    if (meeting.meetingStatus === eMEETING_STATUS.SCHEDULED) {
      throw new BadRequestException('Meeting has not started yet');
    }

    if (meeting.meetingStatus === eMEETING_STATUS.COMPLETED) {
      throw new BadRequestException('Meeting has already ended');
    }

    // Verify check-in code if provided
    if (
      checkInDto.method === eCHECK_IN_METHOD.PIN &&
      checkInDto.checkInCode !== meeting.checkInCode
    ) {
      throw new BadRequestException('Invalid check-in code');
    }

    // Find attendee record
    const attendee = await this.attendeeRepo.findOne({
      where: {
        meetingId: checkInDto.meetingId,
        userId,
        organisationId,
      },
    });

    if (!attendee) {
      throw new NotFoundException('You are not registered for this meeting');
    }

    // Check if already checked in
    if (
      attendee.attendanceStatus === eATTENDANCE_STATUS.CHECKED_IN ||
      attendee.attendanceStatus === eATTENDANCE_STATUS.ATTENDED
    ) {
      throw new BadRequestException('You have already checked in');
    }

    // Update attendee status
    attendee.attendanceStatus = eATTENDANCE_STATUS.CHECKED_IN;
    attendee.checkedInAt = new Date();

    return await this.attendeeRepo.save(attendee);
  }
  //manually check-in attendee(secretary/admin)
  async manualCheckIn(
    organisationId: string,
    meetingId: string,
    userId: string,
    // checkedInBy: string,
  ): Promise<MeetingAttendees> {
    const attendee = await this.attendeeRepo.findOne({
      where: {
        meetingId,
        userId,
        organisationId,
      },
    });

    if (!attendee) {
      throw new NotFoundException('Attendee not found');
    }

    attendee.attendanceStatus = eATTENDANCE_STATUS.CHECKED_IN;
    attendee.checkedInAt = new Date();

    return await this.attendeeRepo.save(attendee);
  }

  //get check-in statistics for a meeting
  async getCheckInStats(
    organisationId: string,
    meetingId: string,
  ): Promise<{
    total: number;
    checkedIn: number;
    notCheckedIn: number;
    percentage: number;
  }> {
    const total = await this.attendeeRepo.count({
      where: { meetingId, organisationId },
    });

    const checkedIn = await this.attendeeRepo.count({
      where: {
        meetingId,
        organisationId,
        attendanceStatus: eATTENDANCE_STATUS.CHECKED_IN,
      },
    });

    return {
      total,
      checkedIn,
      notCheckedIn: total - checkedIn,
      percentage: total > 0 ? (checkedIn / total) * 100 : 0,
    };
  }

  //mark meeting as complete and finalize attendee
  async finalizeAttendance(
    organisationId: string,
    meetingId: string,
  ): Promise<void> {
    //update all checked-in attendees to attended
    await this.attendeeRepo
      .createQueryBuilder()
      .update(MeetingAttendees)
      .set({ attendanceStatus: eATTENDANCE_STATUS.ATTENDED })
      .andWhere('meetingId =:meetingId', { meetingId })
      .andWhere('organisationId =: organisationId', { organisationId })
      .andWhere('status =: status', {
        attendanceStatus: eATTENDANCE_STATUS.CHECKED_IN,
      })
      .execute();

    //mark all others as absent (except declined)
    await this.attendeeRepo
      .createQueryBuilder()
      .update(MeetingAttendees)
      .set({ attendanceStatus: eATTENDANCE_STATUS.ABSENT })
      .where('meetingId =: meetingId', { meetingId })
      .andWhere('organisationId = :organisationId', { organisationId })
      .andWhere('attendanceStatus NOT IN (:...statuses', {
        statuses: [eATTENDANCE_STATUS.ATTENDED, eATTENDANCE_STATUS.DECLINED],
      })
      .execute();
  }

  //get all check-in attendees
  async getCheckedInAttendees(
    organisationId: string,
    meetingId: string,
  ): Promise<MeetingAttendees[]> {
    return await this.attendeeRepo.find({
      where: {
        meetingId,
        organisationId,
        attendanceStatus: eATTENDANCE_STATUS.CHECKED_IN,
      },
      relations: ['user'],
      order: { checkedInAt: 'ASC' },
    });
  }
}
