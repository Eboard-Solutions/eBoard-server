import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThanOrEqual, In } from 'typeorm';
import { FinanceData } from './models/finance-data.model';
import { BudgetStatus } from '../../common/enums/budget-status.enum';
import { DashboardStats } from './models/dashboard-stats.model';
import { RequestWithUser } from '../auth/decorators/get-user.decorator';
import { ResponseObject } from '../../common/api-response.model';
import { Meeting } from '../meetings/entities/meeting.entity';
import { MeetingAttendees } from '../meetings/entities/meeting-attendees.entity';
import { TaskEntity } from '../tasks/entities/task.entity';
import { PollEntity } from '../polls/entities/poll.entity';
import { DocumentEntity } from '../documents/entities/document.entity';
import { AnnouncementEntity } from '../announcements/entities/announcement.entity';
import { User } from '../users/entities/user.entity';
import { TaskStatus } from '../../common/enums/task-status.enum';
import { PollStatus } from '../../common/enums/poll-status.enum';
import { UserStatus } from '../../common/enums/status.enum';
import {
  eATTENDANCE_STATUS,
  eMEETING_STATUS,
} from '../../common/enums/meeting.enum';

const MONTH_LABELS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

@Injectable()
export class OverviewService {
  constructor(
    @InjectRepository(Meeting)
    private readonly meetingRepo: Repository<Meeting>,
    @InjectRepository(MeetingAttendees)
    private readonly attendeeRepo: Repository<MeetingAttendees>,
    @InjectRepository(TaskEntity)
    private readonly taskRepo: Repository<TaskEntity>,
    @InjectRepository(PollEntity)
    private readonly pollRepo: Repository<PollEntity>,
    @InjectRepository(DocumentEntity)
    private readonly documentRepo: Repository<DocumentEntity>,
    @InjectRepository(AnnouncementEntity)
    private readonly announcementRepo: Repository<AnnouncementEntity>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async getFinanceData(_user: RequestWithUser) {
    const data: FinanceData = {
      budget: {
        total: {
          label: 'Total Budget',
          amount: 5000000,
          subtext: `Fiscal Year 2026`,
        },
        spent: {
          label: 'Total Spent',
          amount: 3750000,
          subtext: '75% of allocation',
        },
        categories: [
          {
            id: '1',
            fiscalYear: '2026',
            category: 'Operations',
            allocated: 2000000,
            spent: 1500000,
            status: BudgetStatus.ACTIVE,
          },
        ],
      },
      recentExpenses: [],
    };

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Finance data retrieved successfully',
      data: data,
    });
  }

  async getDashboardStats(user: RequestWithUser) {
    const organisationId = user.organisationId;

    // Run independent queries in parallel keeps the analytics endpoint
    // snappy enough that the dashboard's 90s polling cadence doesn't pile up.
    const [
      upcomingMeetings,
      openTasks,
      activePolls,
      recentDocuments,
      attendanceTrend,
    ] = await Promise.all([
      organisationId ? this.fetchUpcomingMeetings(organisationId) : Promise.resolve([]),
      organisationId ? this.fetchOpenTasks(organisationId) : Promise.resolve([]),
      organisationId ? this.fetchActivePolls(organisationId) : Promise.resolve([]),
      organisationId ? this.fetchRecentDocuments(organisationId) : Promise.resolve([]),
      organisationId ? this.fetchAttendanceTrend(organisationId) : Promise.resolve([]),
    ]);

    const data: DashboardStats = {
      upcomingMeetings: upcomingMeetings as any,
      openTasks,
      activePolls,
      budgetSummary: {
        totalAllocated: 5000000,
        totalSpent: 3750000,
        percentage: 75.0,
      },
      recentDocuments,
      attendanceTrend,
    };

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Dashboard statistics retrieved successfully',
      data: data,
    });
  }

  private async fetchUpcomingMeetings(organisationId: string): Promise<Meeting[]> {
    const now = new Date();
    return this.meetingRepo
      .createQueryBuilder('meeting')
      .where('meeting.organisationId = :organisationId', { organisationId })
      .andWhere('meeting.scheduledDate >= :now', { now })
      .andWhere('meeting.meetingStatus != :cancelled', {
        cancelled: eMEETING_STATUS.CANCELLED,
      })
      .orderBy('meeting.scheduledDate', 'ASC')
      .addOrderBy('meeting.startTime', 'ASC')
      .take(5)
      .getMany();
  }

  private async fetchOpenTasks(organisationId: string): Promise<TaskEntity[]> {
    return this.taskRepo.find({
      where: {
        organisationId,
        status: In([TaskStatus.TODO, TaskStatus.IN_PROGRESS, TaskStatus.REVIEW]),
      } as any,
      order: { createdAt: 'DESC' } as any,
      take: 10,
    });
  }

  private async fetchActivePolls(organisationId: string): Promise<PollEntity[]> {
    return this.pollRepo.find({
      where: { organisationId, status: PollStatus.ACTIVE } as any,
      order: { createdAt: 'DESC' } as any,
      take: 5,
    });
  }

  private async fetchRecentDocuments(organisationId: string): Promise<DocumentEntity[]> {
    // organisationId is `select: false`, so we have to ask for it explicitly
    // before the WHERE clause can compile.
    return this.documentRepo
      .createQueryBuilder('document')
      .addSelect('document.organisationId')
      .addSelect('document.uploadedBy')
      .addSelect('document.version')
      .addSelect('document.createdAt')
      .where('document.organisationId = :organisationId', { organisationId })
      .orderBy('document.uploadedAt', 'DESC')
      .take(5)
      .getMany();
  }

  /**
   * Last 6 months of meeting attendance, expressed as the % of invitees who
   * actually attended (status = ATTENDED or CHECKED_IN). Months with no
   * meetings are reported as 0 so the chart doesn't have gaps.
   */
  private async fetchAttendanceTrend(
    organisationId: string,
  ): Promise<{ month: string; value: number }[]> {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    // Pull every meeting in the window with its attendees in one query, then
    // bucket in memory avoids 6 round-trips and keeps the SQL simple enough
    // to work across Postgres + SQLite test setups.
    const meetings = await this.meetingRepo
      .createQueryBuilder('meeting')
      .leftJoinAndSelect('meeting.attendees', 'attendees')
      .where('meeting.organisationId = :organisationId', { organisationId })
      .andWhere('meeting.scheduledDate >= :start', { start })
      .andWhere('meeting.scheduledDate <= :end', { end: now })
      .getMany();

    type Bucket = { invited: number; attended: number };
    const buckets: Record<string, Bucket> = {};
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      buckets[key] = { invited: 0, attended: 0 };
    }

    for (const meeting of meetings) {
      const d = new Date(meeting.scheduledDate);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      const bucket = buckets[key];
      if (!bucket) continue;
      const attendees = meeting.attendees ?? [];
      bucket.invited += attendees.length;
      bucket.attended += attendees.filter(
        (a) =>
          a.attendanceStatus === eATTENDANCE_STATUS.ATTENDED ||
          a.attendanceStatus === eATTENDANCE_STATUS.CHECKED_IN,
      ).length;
    }

    return Object.entries(buckets).map(([key, b]) => {
      const monthIdx = Number(key.split('-')[1]);
      const value = b.invited > 0 ? Math.round((b.attended / b.invited) * 100) : 0;
      return { month: MONTH_LABELS[monthIdx] ?? '', value };
    });
  }

  /**
   * Single source of truth for entity counts used by sidebar badges,
   * dashboard stat cards, and page headers. Every consumer shares the same
   * numbers so nothing can get out of sync.
   *
   * Sidebar-specific counts are user-scoped:
   *   - myOpenTasks: tasks assigned to the calling user that are not completed/cancelled
   *   - myUnvotedPolls: active polls the calling user has not yet voted on
   */
  async getCounts(user: RequestWithUser) {
    const orgId = user.organisationId;
    const userId = user.userId;
    const now = new Date();
    const todayMidnight = new Date(now);
    todayMidnight.setHours(0, 0, 0, 0);

    const [
      upcomingMeetings,
      totalMeetings,
      myOpenTasks,
      totalOpenTasks,
      overdueTasks,
      activePolls,
      totalPolls,
      totalDocuments,
      totalAnnouncements,
      totalMembers,
      votingMembers,
      pendingInvitations,
    ] = await Promise.all([
      // Upcoming meetings: scheduledDate >= today midnight, not cancelled/completed
      orgId
        ? this.meetingRepo
            .createQueryBuilder('m')
            .where('m.organisationId = :orgId', { orgId })
            .andWhere('m.scheduledDate >= :todayMidnight', { todayMidnight })
            .andWhere('m.meetingStatus NOT IN (:...excluded)', {
              excluded: [eMEETING_STATUS.CANCELLED, eMEETING_STATUS.COMPLETED],
            })
            .getCount()
        : Promise.resolve(0),

      // Total meetings (not cancelled)
      orgId
        ? this.meetingRepo
            .createQueryBuilder('m')
            .where('m.organisationId = :orgId', { orgId })
            .andWhere('m.meetingStatus != :cancelled', {
              cancelled: eMEETING_STATUS.CANCELLED,
            })
            .getCount()
        : Promise.resolve(0),

      // My open tasks (assigned to me, not completed/cancelled)
      orgId
        ? this.taskRepo
            .createQueryBuilder('t')
            .addSelect('t.organisationId')
            .where('t.organisationId = :orgId', { orgId })
            .andWhere('t.assigneeId = :userId', { userId })
            .andWhere('t.status NOT IN (:...done)', { done: [TaskStatus.COMPLETED, TaskStatus.CANCELLED] })
            .getCount()
        : Promise.resolve(0),

      // Total open tasks (org-wide)
      orgId
        ? this.taskRepo
            .createQueryBuilder('t')
            .addSelect('t.organisationId')
            .where('t.organisationId = :orgId', { orgId })
            .andWhere('t.status NOT IN (:...done)', { done: [TaskStatus.COMPLETED, TaskStatus.CANCELLED] })
            .getCount()
        : Promise.resolve(0),

      // Overdue tasks: due date in the past AND not completed/cancelled
      orgId
        ? this.taskRepo
            .createQueryBuilder('t')
            .addSelect('t.organisationId')
            .where('t.organisationId = :orgId', { orgId })
            .andWhere('t.status NOT IN (:...done)', { done: [TaskStatus.COMPLETED, TaskStatus.CANCELLED] })
            .andWhere('t.dueDate < :nowMs', { nowMs: Date.now() })
            .getCount()
        : Promise.resolve(0),

      // Active polls (org-wide)
      orgId
        ? this.pollRepo
            .createQueryBuilder('p')
            .addSelect('p.organisationId')
            .where('p.organisationId = :orgId', { orgId })
            .andWhere('p.status = :active', { active: PollStatus.ACTIVE })
            .getCount()
        : Promise.resolve(0),

      // Total polls
      orgId
        ? this.pollRepo
            .createQueryBuilder('p')
            .addSelect('p.organisationId')
            .where('p.organisationId = :orgId', { orgId })
            .getCount()
        : Promise.resolve(0),

      // Total documents
      orgId
        ? this.documentRepo
            .createQueryBuilder('d')
            .addSelect('d.organisationId')
            .where('d.organisationId = :orgId', { orgId })
            .getCount()
        : Promise.resolve(0),

      // Total announcements
      orgId
        ? this.announcementRepo
            .createQueryBuilder('a')
            .addSelect('a.organisationId')
            .where('a.organisationId = :orgId', { orgId })
            .getCount()
        : Promise.resolve(0),

      // Total active members
      orgId
        ? this.userRepo.count({
            where: { organisationId: orgId, status: UserStatus.ACTIVE },
          })
        : Promise.resolve(0),

      // Voting members (for now, all active non-suspended members count)
      orgId
        ? this.userRepo.count({
            where: { organisationId: orgId, status: UserStatus.ACTIVE },
          })
        : Promise.resolve(0),

      // Pending invitations
      orgId
        ? this.userRepo.count({
            where: [
              { organisationId: orgId, status: UserStatus.INVITED },
              { organisationId: orgId, status: UserStatus.PENDING },
            ],
          })
        : Promise.resolve(0),
    ]);

    // Compute myUnvotedPolls: active polls where user hasn't voted yet.
    // We need to load the JSONB options to check voterIds.
    let myUnvotedPolls = 0;
    if (orgId && activePolls > 0) {
      const activePollRows = await this.pollRepo
        .createQueryBuilder('p')
        .addSelect('p.organisationId')
        .where('p.organisationId = :orgId', { orgId })
        .andWhere('p.status = :active', { active: PollStatus.ACTIVE })
        .getMany();

      myUnvotedPolls = activePollRows.filter((poll) => {
        const hasVoted = (poll.options || []).some(
          (opt) => Array.isArray(opt.voterIds) && opt.voterIds.includes(userId),
        );
        return !hasVoted;
      }).length;
    }

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Counts retrieved successfully',
      data: {
        meetings: {
          upcoming: upcomingMeetings,
          total: totalMeetings,
        },
        tasks: {
          myOpen: myOpenTasks,
          totalOpen: totalOpenTasks,
          overdue: overdueTasks,
        },
        polls: {
          active: activePolls,
          myUnvoted: myUnvotedPolls,
          total: totalPolls,
        },
        documents: {
          total: totalDocuments,
        },
        announcements: {
          total: totalAnnouncements,
        },
        members: {
          total: totalMembers,
          voting: votingMembers,
          pendingInvitations,
        },
      },
    });
  }
}
