import { ExpenseEntity } from '../entities/expense.entity';
import { BudgetData } from './budget-data.model';

export class FinanceData {
  budget: {
    total: { label: string; amount: number; subtext: string };
    spent: { label: string; amount: number; subtext: string };
    categories: BudgetData[];
  };
  recentExpenses: ExpenseEntity[];
}
