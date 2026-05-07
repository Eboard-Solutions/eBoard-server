import { HttpStatus, Injectable } from '@nestjs/common';
import { FinanceData } from './models/finance-data.model';
import { BudgetStatus } from '../../common/enums/budget-status.enum';
import { DashboardStats } from './models/dashboard-stats.model';
import { RequestWithUser } from '../auth/decorators/get-user.decorator';
import { ResponseObject } from '../../common/api-response.model';

@Injectable()
export class OverviewService {
  constructor() {}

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
    const data: DashboardStats = {
      upcomingMeetings: [],
      openTasks: [],
      activePolls: [],
      budgetSummary: {
        totalAllocated: 5000000,
        totalSpent: 3750000,
        percentage: 75.0,
      },
      recentDocuments: [],
      attendanceTrend: [
        { month: 'Jan', value: 85 },
        { month: 'Feb', value: 92 },
      ],
    };

    return new ResponseObject({
      statusCode: HttpStatus.OK,
      message: 'Dashboard statistics retrieved successfully',
      data: data,
    });
  }
}
