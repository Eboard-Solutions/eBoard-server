import { Injectable } from '@nestjs/common';
import { FinanceData } from './models/finance-data.model';
import { BudgetStatus } from 'src/common/enums/budget-status.enum';
import { DashboardStats } from './models/dashboard-stats.model';

@Injectable()
export class OverviewService {
  constructor() {}

  async getFinanceData(): Promise<FinanceData> {
    return {
      budget: {
        total: { label: 'Total Budget', amount: 5000000, subtext: 'Fiscal Year 2025' },
        spent: { label: 'Total Spent', amount: 3750000, subtext: '75% of allocation' },
        categories: [
          {
            id: '1',
            fiscalYear: '2025',
            category: 'Operations',
            allocated: 2000000,
            spent: 1500000,
            status: BudgetStatus.ACTIVE,
          },
        ],
      },
      recentExpenses: [], 
    };
  }

  async getDashboardStats(): Promise<DashboardStats> {
    return {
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
        { month: 'Sept', value: 85 },
        { month: 'Oct', value: 92 },
      ],
    };
  }
}