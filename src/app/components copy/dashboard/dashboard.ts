import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ExpenseFormComponent } from '../expense-form/expense-form';
import { ExpenseListComponent } from '../expense-list/expense-list';
import { Expense } from '../../models/expense';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, ExpenseFormComponent, ExpenseListComponent],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class DashboardComponent implements OnInit {
  constructor() {}

  ngOnInit(): void {}

  onEditExpense(expense: Expense): void {
    // This will be handled by the expense form component
    // The expense list will emit the expense to edit
  }
}
