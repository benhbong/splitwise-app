import { Component, OnInit, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ExpenseService } from '../../services/expense';
import { Expense } from '../../models/expense';

@Component({
  selector: 'app-expense-list',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './expense-list.html',
  styleUrl: './expense-list.scss',
})
export class ExpenseListComponent implements OnInit {
  expenses: Expense[] = [];
  totalExpenses: number = 0;
  @Output() editExpense = new EventEmitter<Expense>();

  constructor(private expenseService: ExpenseService) {}

  ngOnInit(): void {
    this.loadExpenses();
  }

  private loadExpenses(): void {
    this.expenseService.getExpenses().subscribe(async (expenses) => {
      this.expenses = expenses;
      this.totalExpenses = await this.expenseService.getTotalExpenses();
    });
  }

  editExpenseItem(expense: Expense): void {
    this.editExpense.emit(expense);
  }

  async deleteExpense(id: string): Promise<void> {
    if (confirm('Are you sure you want to delete this expense?')) {
      try {
        await this.expenseService.deleteExpense(id);
      } catch (error) {
        console.error('Error deleting expense:', error);
        // You can add user notification here
      }
    }
  }

  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  formatAmount(amount: number): string {
    return `$${amount.toFixed(2)}`;
  }

  getPerPersonAmount(expense: Expense): string {
    const perPerson = expense.amount / expense.splitBetween.length;
    return this.formatAmount(perPerson);
  }
}
