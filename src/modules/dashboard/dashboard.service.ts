import { Injectable, HttpStatus } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThanOrEqual } from 'typeorm';
import { RequestWithUser } from '../auth/decorators/get-user.decorator';
import { ResponseObject } from '../../common/api-response.model';
import { TaskStatus } from 'src/common/enums/task-status.enum';
import { eMEETING_STATUS, eATTENDANCE_STATUS } from 'src/common/enums/meeting.enum';
import { PollStatus } from 'src/common/enums/poll-status.enum';
import { AnnouncementEntity } from '../announcements/entities/announcement.entity';
import { DocumentEntity } from '../documents/entities/document.entity';
import { Meeting } from '../meetings/entities';
import { MeetingAttendees } from '../meetings/entities';
import { PollEntity } from '../polls/entities/poll.entity';
import { TaskEntity } from '../tasks/entities/task.entity';
import { DashboardSummary } from './dto/dashboard.dto';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(AnnouncementEntity)
    private readonly announcementRepo: Repository<AnnouncementEntity>,
    @InjectRepository(DocumentEntity)
    private readonly documentRepo: Repository<DocumentEntity>,
    @InjectRepository(Meeting)
    private readonly meetingRepo: Repository<Meeting>,
    @InjectRepository(MeetingAttendees)
    private readonly attendeeRepo: Repository<MeetingAttendees>, // Added
    @InjectRepository(PollEntity)
    private readonly pollRepo: Repository<PollEntity>,
    @InjectRepository(TaskEntity)
    private readonly taskRepo: Repository<TaskEntity>,
  ) {}

  async getSummary(user: RequestWithUser): Promise<ResponseObject<DashboardSummary>> {
    const orgId = user.organisationId;
    const userId = user.userId;
    const nowTimestamp = Date.now();
    const now = new Date();

    // Calculate timestamp for 7 days ago for "Recent" metrics
    const sevenDaysAgoTimestamp = nowTimestamp - (7 * 24 * 60 * 60 * 1000);

    const [
      announcementCounts,
      latestAnnouncements,
      upcomingMeetings,
      pendingRsvps,
      taskMetrics,
      docMetrics,
      pollCounts,
    ] = await Promise.all([
      // Announcements
      this.announcementRepo.createQueryBuilder('a')
        .select("COUNT(*)", "total")
        .addSelect("COUNT(*) FILTER (WHERE a.isPinned = true)", "pinned")
        .where("a.organisationId = :orgId", { orgId })
        .getRawOne(),

      this.announcementRepo.find({
        where: { organisationId: orgId },
        order: { publishedAt: 'DESC' },
        take: 3
      }),

      // Meetings & RSVP Status
      this.meetingRepo.find({
        where: {
          organisationId: orgId,
          meetingStatus: eMEETING_STATUS.SCHEDULED,
          scheduledDate: MoreThanOrEqual(now)
        },
        order: { scheduledDate: 'ASC' },
        take: 5
      }),

      // Count meetings where user is invited but hasn't responded (PENDING RSVP)
      this.attendeeRepo.count({
        where: {
          organisationId: orgId,
          userId: userId,
          attendanceStatus: eATTENDANCE_STATUS.INVITED // Assuming INVITED means not yet acted upon
        }
      }),

      // Tasks Metrics
      this.taskRepo.createQueryBuilder('t')
        .select("COUNT(*) FILTER (WHERE t.status = :todo)", "todo")
        .addSelect("COUNT(*) FILTER (WHERE t.status = :inProgress)", "inProgress")
        .addSelect("COUNT(*) FILTER (WHERE t.dueDate < :now AND t.status != 'COMPLETED')", "overdue")
        .where("t.organisationId = :orgId", { orgId })
        .andWhere("t.assigneeId = :userId", { userId })
        .setParameters({
          todo: TaskStatus.TODO,
          inProgress: TaskStatus.IN_PROGRESS,
          now: nowTimestamp
        })
        .getRawOne(),

      // Documents Metrics
      this.documentRepo.createQueryBuilder('d')
        .select("COUNT(*)", "count")
        .addSelect("SUM(d.fileSize)", "totalSize")
        .addSelect("COUNT(*) FILTER (WHERE d.uploadedAt >= :recent)", "recent")
        .where("d.organisationId = :orgId", { orgId })
        .setParameter("recent", sevenDaysAgoTimestamp)
        .getRawOne(),

      this.pollRepo.count({
        where: { organisationId: orgId, status: PollStatus.ACTIVE }
      })
    ]);

    const data: DashboardSummary = {
      announcements: {
        total: parseInt(announcementCounts.total) || 0,
        pinned: parseInt(announcementCounts.pinned) || 0,
        latest: latestAnnouncements,
      },
      meetings: {
        upcomingCount: upcomingMeetings.length,
        pendingMyRsvp: pendingRsvps,
        nextMeeting: upcomingMeetings[0] || null,
      },
      tasks: {
        todo: parseInt(taskMetrics.todo) || 0,
        inProgress: parseInt(taskMetrics.inProgress) || 0,
        overdue: parseInt(taskMetrics.overdue) || 0,
      },
      documents: {
        totalCount: parseInt(docMetrics.count) || 0,
        recentUploads: parseInt(docMetrics.recent) || 0,
        storageUsed: parseInt(docMetrics.totalSize || 0),
      },
      polls: {
        active: pollCounts,
        expiredRecent: 0,
      },
    };

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Dashboard data compiled successfully',
      data,
    });
  }
}