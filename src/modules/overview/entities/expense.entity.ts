import { ExpenseStatus } from '../../../common/enums/expense-status.enum';

export class ExpenseEntity {
  id: string;
  budgetId: string;
  title: string;
  description?: string;
  amount: number;
  category: string;
  date: number;
  receiptUrl?: string;
  status: ExpenseStatus = ExpenseStatus.PENDING;
  submittedBy: string;
  submittedByName?: string;
  submittedAt: number = Date.now();
  approvedBy?: string;
  approvedAt?: number;
}
