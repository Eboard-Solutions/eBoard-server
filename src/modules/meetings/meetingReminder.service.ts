// File: server/src/modules/meetings/services/reminder.service.ts

import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { Meeting, MeetingReminder, MeetingAttendees } from './entities/index';
import { CreateReminderDto } from './dto/index';
import {
  eREMINDER_TYPE,
  eREMINDER_STATUS,
} from '../../common/enums/meeting.enum';
import { Cron, CronExpression } from '@nestjs/schedule';
import { EmailService } from '../email/email.service';

@Injectable()
export class ReminderService {
  constructor(
    @InjectRepository(Meeting)
    private meetingRepo: Repository<Meeting>,
    @InjectRepository(MeetingReminder)
    private reminderRepo: Repository<MeetingReminder>,
    @InjectRepository(MeetingAttendees)
    private attendeeRepo: Repository<MeetingAttendees>,
    private readonly emailService: EmailService,
  ) {}

  // Create reminders for a meeting
  async createReminders(
    organisationId: string,
    userId: string,
    createDto: CreateReminderDto,
  ): Promise<MeetingReminder[]> {
    const meeting = await this.meetingRepo.findOne({
      where: {
        meetingId: createDto.meetingId,
        organisationId,
      },
    });

    if (!meeting) {
      throw new NotFoundException('Meeting not found');
    }

    // Calculate scheduled time
    const meetingTime = new Date(meeting.scheduledDate);
    const scheduledFor = new Date(
      meetingTime.getTime() - createDto.minutesBefore * 60000, // Convert minutes to milliseconds
    );

    // If no specific users provided, get all attendees
    let userIds = createDto.userIds;
    if (!userIds || userIds.length === 0) {
      const attendees = await this.attendeeRepo.find({
        where: { meetingId: meeting.meetingId },
        select: ['userId'],
      });
      userIds = attendees.map((a) => a.userId);
    }

    // Create reminders for each user and each reminder type
    const reminders: MeetingReminder[] = [];

    for (const reminderUserId of userIds) {
      for (const type of createDto.types) {
        const reminder = this.reminderRepo.create({
          meetingId: meeting.meetingId,
          organisationId,
          userId: reminderUserId,
          type,
          status: eREMINDER_STATUS.SCHEDULED,
          scheduledFor,
          minutesBefore: createDto.minutesBefore,
          message: createDto.customMessage,
        });

        const saved = await this.reminderRepo.save(reminder);
        reminders.push(saved);
      }
    }

    return reminders;
  }

  // Get reminders for a meeting
  async getRemindersByMeeting(
    organisationId: string,
    meetingId: string,
  ): Promise<MeetingReminder[]> {
    return await this.reminderRepo.find({
      where: { meetingId, organisationId },
      relations: ['user', 'meeting'],
      order: { scheduledFor: 'ASC' },
    });
  }

  // Get reminders for a user
  async getRemindersByUser(
    organisationId: string,
    userId: string,
    onlyUnread = false,
  ): Promise<MeetingReminder[]> {
    const where: Partial<MeetingReminder> = { userId, organisationId };

    if (onlyUnread) {
      where.isRead = false;
      where.status = eREMINDER_STATUS.SENT;
    }

    return await this.reminderRepo.find({
      where,
      relations: ['meeting'],
      order: { scheduledFor: 'DESC' },
      take: 50,
    });
  }

  // Mark reminder as read
  async markAsRead(
    organisationId: string,
    reminderId: string,
    userId: string,
  ): Promise<MeetingReminder> {
    const reminder = await this.reminderRepo.findOne({
      where: { reminderId, userId, organisationId },
    });

    if (!reminder) {
      throw new NotFoundException('Reminder not found');
    }

    reminder.isRead = true;
    reminder.readAt = new Date();

    return await this.reminderRepo.save(reminder);
  }

  // Delete/cancel reminder
  async cancelReminder(
    organisationId: string,
    reminderId: string,
  ): Promise<void> {
    const reminder = await this.reminderRepo.findOne({
      where: { reminderId, organisationId },
    });

    if (!reminder) {
      throw new NotFoundException('Reminder not found');
    }

    if (reminder.status === eREMINDER_STATUS.SENT) {
      throw new BadRequestException(
        'Cannot cancel a reminder that has already been sent',
      );
    }

    reminder.status = eREMINDER_STATUS.CANCELLED;
    await this.reminderRepo.save(reminder);
  }

  // Process pending reminders (called by cron job)
  @Cron(CronExpression.EVERY_MINUTE)
  async processPendingReminders(): Promise<void> {
    const now = new Date();

    // Get all reminders that should be sent
    const reminders = await this.reminderRepo.find({
      where: {
        status: eREMINDER_STATUS.SCHEDULED,
        scheduledFor: LessThan(now),
      },
      relations: ['meeting', 'user'],
      take: 100, // Process 100 at a time
    });

    for (const reminder of reminders) {
      try {
        await this.sendReminder(reminder);
      } catch (error) {
        console.error(`Failed to send reminder ${reminder.reminderId}:`, error);
        reminder.status = eREMINDER_STATUS.FAILED;
        await this.reminderRepo.save(reminder);
      }
    }
  }

  // Send individual reminder
  private async sendReminder(reminder: MeetingReminder): Promise<void> {
    // TODO: Integrate with notification service
    // For now, just mark as sent

    console.log(
      `Sending ${reminder.type} reminder for meeting ${reminder.meeting.title}`,
    );

    switch (reminder.type) {
      case eREMINDER_TYPE.EMAIL: {
        // TODO: Send email via notification service
        const attendees = await this.attendeeRepo.find({
          where: { meetingId: reminder.meetingId },
          relations: ['user'],
        });
        await this.emailService.sendMeetingReminder(
          attendees.map((a) => ({
            email: a.user.email,
            name: a.user.firstName,
          })),
          {
            meetingTitle: reminder.meeting.title,
            date: new Date(reminder.meeting.startTime).toLocaleDateString(),
            time: new Date(reminder.meeting.startTime).toLocaleTimeString(),
            location: reminder.meeting.location || 'virtual',
            timeUntil: reminder.reminderTime
              ? `${Math.round((reminder.meeting.startTime.getTime() - Date.now()) / 60000)} minutes`
              : 'soon',
          },
        );
        break;
      }
      case eREMINDER_TYPE.IN_APP:
        // TODO: Create in-app notification
        break;
      case eREMINDER_TYPE.WHATSAPP:
        // TODO: Send WhatsApp message
        break;
      case eREMINDER_TYPE.SMS:
        // TODO: Send SMS
        break;
    }

    reminder.status = eREMINDER_STATUS.SENT;
    reminder.sentAt = new Date();
    await this.reminderRepo.save(reminder);
  }

  // Get reminder statistics
  async getReminderStats(
    organisationId: string,
    meetingId?: string,
  ): Promise<{
    scheduled: number;
    sent: number;
    failed: number;
    cancelled: number;
  }> {
    const where: Partial<MeetingReminder> = { organisationId };
    if (meetingId) {
      where.meetingId = meetingId;
    }

    const [scheduled, sent, failed, cancelled] = await Promise.all([
      this.reminderRepo.count({
        where: { ...where, status: eREMINDER_STATUS.SCHEDULED },
      }),
      this.reminderRepo.count({
        where: { ...where, status: eREMINDER_STATUS.SENT },
      }),
      this.reminderRepo.count({
        where: { ...where, status: eREMINDER_STATUS.FAILED },
      }),
      this.reminderRepo.count({
        where: { ...where, status: eREMINDER_STATUS.CANCELLED },
      }),
    ]);

    return { scheduled, sent, failed, cancelled };
  }
}
