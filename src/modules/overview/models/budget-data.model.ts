import { BudgetStatus } from '../../../common/enums/budget-status.enum';

export class BudgetData {
  id: string;
  fiscalYear: string;
  category: string;
  allocated: number;
  spent: number;
  status: BudgetStatus;
  approvedBy?: string;
  approvedAt?: number;
}
