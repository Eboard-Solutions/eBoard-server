import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThanOrEqual } from 'typeorm';
import { Meeting } from '../meetings/entities';
import { TaskEntity } from '../tasks/entities/task.entity';
import { PollEntity } from '../polls/entities/poll.entity';
import { DocumentEntity } from '../documents/entities/document.entity';
import { RequestWithUser } from '../auth/decorators/get-user.decorator';
import { ResponseObject } from '../../common/api-response.model';
import { DashboardStats } from './models/dashboard-stats.model';
import { FinanceData } from './models/finance-data.model';
import { BudgetStatus } from 'src/common/enums/budget-status.enum';
import { TaskStatus } from 'src/common/enums/task-status.enum';
import { PollStatus } from 'src/common/enums/poll-status.enum';

@Injectable()
export class OverviewService {
  constructor(
    @InjectRepository(Meeting)
    private readonly meetingRepo: Repository<Meeting>,
    @InjectRepository(TaskEntity)
    private readonly taskRepo: Repository<TaskEntity>,
    @InjectRepository(PollEntity)
    private readonly pollRepo: Repository<PollEntity>,
    @InjectRepository(DocumentEntity)
    private readonly documentRepo: Repository<DocumentEntity>,
  ) {}

  async getFinanceData(user: RequestWithUser) {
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
    const orgId = user.organisationId;

    const [meetings, tasks, polls, documents] = await Promise.all([
      this.meetingRepo.find({
        where: {
          organisationId: orgId,
          scheduledDate: MoreThanOrEqual(new Date())
        },
        order: { scheduledDate: 'ASC' },
        take: 5,
      }),
      this.taskRepo.find({
        where: {
          organisationId: orgId,
          status: TaskStatus.TODO
        },
        order: { dueDate: 'ASC' },
        take: 5,
      }),
      this.pollRepo.find({
        where: {
          organisationId: orgId,
          status: PollStatus.ACTIVE
        },
        order: { createdAt: 'DESC' },
        take: 3,
      }),
      this.documentRepo.find({
        where: { organisationId: orgId },
        order: { uploadedAt: 'DESC' },
        take: 5,
      }),
    ]);

    const data: DashboardStats = {
      upcomingMeetings: meetings as any,
      openTasks: tasks,
      activePolls: polls,
      budgetSummary: {
        totalAllocated: 5000000,
        totalSpent: 3750000,
        percentage: 75.0,
      },
      recentDocuments: documents,
      attendanceTrend: [
        { month: 'Jan', value: 85 },
        { month: 'Feb', value: 78 },
        { month: 'Mar', value: 92 },
        { month: 'Apr', value: 88 },
        { month: 'May', value: 95 },
      ],
    };

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Dashboard statistics retrieved successfully',
      data: data,
    });
  }
}