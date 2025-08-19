import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ExpenseService } from '../../services/expense';
import { TripService } from '../../services/trip';
import { SplitResult, Expense, Trip } from '../../models/expense';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-split-summary',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './split-summary.html',
  styleUrl: './split-summary.scss',
})
export class SplitSummaryComponent implements OnInit, OnDestroy {
  splitResults: SplitResult[] = [];
  totalExpenses: number = 0;
  expenses: Expense[] = [];
  currentTrip: Trip | null = null;

  private subscriptions: Subscription[] = [];

  constructor(private expenseService: ExpenseService, private tripService: TripService) {}

  ngOnInit(): void {
    this.loadSplitResults();
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach((sub) => sub.unsubscribe());
  }

  private loadSplitResults(): void {
    // Subscribe to current trip from Firebase
    const tripSub = this.tripService.getCurrentTrip().subscribe((trip) => {
      this.currentTrip = trip;
    });
    this.subscriptions.push(tripSub);

    // Subscribe to split results from Firebase
    const splitResultsSub = this.expenseService.getSplitResults().subscribe((results) => {
      this.splitResults = results;
    });
    this.subscriptions.push(splitResultsSub);

    // Subscribe to expenses from Firebase and calculate total
    const expensesSub = this.expenseService.getExpenses().subscribe((expenses) => {
      this.expenses = expenses;
      this.calculateTotalExpenses();
      this.calculateSplitsForCurrentTrip();
    });
    this.subscriptions.push(expensesSub);
  }

  private calculateTotalExpenses(): void {
    // Calculate total for current trip if one is selected, otherwise all expenses
    if (this.currentTrip) {
      const tripExpenses = this.expenses.filter(
        (expense) => expense.tripId === this.currentTrip!.id
      );
      this.totalExpenses = tripExpenses.reduce((total, expense) => total + expense.amount, 0);
    } else {
      this.totalExpenses = this.expenses.reduce((total, expense) => total + expense.amount, 0);
    }
  }

  private calculateSplitsForCurrentTrip(): void {
    if (!this.currentTrip) return;

    const personTotals = new Map<string, { paid: number; owed: number }>();

    // Initialize totals for current trip members
    this.currentTrip.members.forEach((member) => {
      personTotals.set(member, { paid: 0, owed: 0 });
    });

    // Get expenses for current trip
    const tripExpenses = this.expenses.filter((expense) => expense.tripId === this.currentTrip!.id);

    // Calculate totals for trip expenses
    tripExpenses.forEach((expense) => {
      const paidBy = expense.paidBy;
      const amount = expense.amount;
      const splitCount = expense.splitBetween.length;
      const perPerson = amount / splitCount;

      // Add to paid total
      const paidTotal = personTotals.get(paidBy);
      if (paidTotal) {
        paidTotal.paid += amount;
      }

      // Add to owed total for each person in split
      expense.splitBetween.forEach((member) => {
        const memberTotal = personTotals.get(member);
        if (memberTotal) {
          memberTotal.owed += perPerson;
        }
      });
    });

    // Calculate final balances for trip
    const tripSplitResults: SplitResult[] = [];
    personTotals.forEach((totals, person) => {
      const balance = totals.paid - totals.owed;
      if (Math.abs(balance) > 0.01) {
        // Only show significant balances
        tripSplitResults.push({
          person,
          amount: Math.abs(balance),
          type: balance > 0 ? 'owed' : 'owes',
        });
      }
    });

    // Update split results with trip-specific data if we have a current trip
    if (tripSplitResults.length > 0) {
      this.splitResults = tripSplitResults;
    }
  }

  formatAmount(amount: number): string {
    return `$${amount.toFixed(2)}`;
  }

  getOwedResults(): SplitResult[] {
    return this.splitResults.filter((result) => result.type === 'owed');
  }

  getOwesResults(): SplitResult[] {
    return this.splitResults.filter((result) => result.type === 'owes');
  }

  getTotalOwed(): number {
    return this.getOwedResults().reduce((total, result) => total + result.amount, 0);
  }

  getTotalOwes(): number {
    return this.getOwesResults().reduce((total, result) => total + result.amount, 0);
  }

  isBalanced(): boolean {
    return Math.abs(this.getTotalOwed() - this.getTotalOwes()) < 0.01;
  }

  isInTripContext(): boolean {
    return !!this.currentTrip;
  }

  getTripName(): string {
    return this.currentTrip?.name || 'All Expenses';
  }

  getTripExpenseCount(): number {
    if (!this.currentTrip) {
      return this.expenses.length;
    }
    return this.expenses.filter((expense) => expense.tripId === this.currentTrip!.id).length;
  }

  getTripMemberCount(): number {
    return this.currentTrip?.members.length || 0;
  }
}
