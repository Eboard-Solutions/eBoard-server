import { DocumentEntity } from '../../documents/entities/document.entity';
import { TaskEntity } from '../../tasks/entities/task.entity';
import { PollEntity } from '../../polls/entities/poll.entity';

export class DashboardStats {
  upcomingMeetings: [];
  openTasks: TaskEntity[];
  activePolls: PollEntity[];
  budgetSummary: {
    totalAllocated: number;
    totalSpent: number;
    percentage: number;
  };
  recentDocuments: DocumentEntity[];
  attendanceTrend: { month: string; value: number }[];
}
