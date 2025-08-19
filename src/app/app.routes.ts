import { Routes } from '@angular/router';
import { ExpenseFormComponent } from './components copy/expense-form/expense-form';
import { ExpenseListComponent } from './components copy/expense-list/expense-list';
import { SplitSummaryComponent } from './components copy/split-summary/split-summary';
import { TripFormComponent } from './components copy/trip-form/trip-form';
import { DashboardComponent } from './components copy/dashboard/dashboard';

export const routes: Routes = [
  { path: '', redirectTo: '/dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: DashboardComponent },
  { path: 'trips', component: TripFormComponent },
  { path: 'add-expense', component: ExpenseFormComponent },
  { path: 'expense-history', component: ExpenseListComponent },
  { path: 'split-summary', component: SplitSummaryComponent },
  { path: '**', redirectTo: '/dashboard' },
];
