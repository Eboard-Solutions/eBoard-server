import { DocumentEntity } from 'src/modules/documents/entities/document.entity';
import { TaskEntity } from 'src/modules/tasks/entities/task.entity';
import { PollEntity } from 'src/modules/polls/entities/poll.entity';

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
