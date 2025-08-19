import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, combineLatest, firstValueFrom } from 'rxjs';
import { map } from 'rxjs/operators';
import { Expense, Person, SplitResult } from '../models/expense';
import { FirestoreService } from './firestore.service';

@Injectable({
  providedIn: 'root',
})
export class ExpenseService {
  private expenses: Expense[] = [];
  private groupMembers: string[] = [];

  private expensesSubject = new BehaviorSubject<Expense[]>([]);
  private membersSubject = new BehaviorSubject<string[]>([]);
  private splitResultsSubject = new BehaviorSubject<SplitResult[]>([]);

  constructor(private firestoreService: FirestoreService) {
    // Initialize with some default members
    this.groupMembers = ['Alice', 'Bob', 'Charlie', 'Diana'];
    this.membersSubject.next(this.groupMembers);

    // Subscribe to current trip changes to update members
    this.firestoreService.getCurrentTrip().subscribe((trip) => {
      if (trip) {
        this.groupMembers = [...trip.members];
        this.membersSubject.next(this.groupMembers);
      }
    });
  }

  // Get observables
  getExpenses(): Observable<Expense[]> {
    return this.firestoreService.getExpenses();
  }

  getMembers(): Observable<string[]> {
    return this.membersSubject.asObservable();
  }

  getSplitResults(): Observable<SplitResult[]> {
    return this.splitResultsSubject.asObservable();
  }

  // Get current trip members
  getCurrentTripMembers(): Observable<string[]> {
    return this.firestoreService.getCurrentTrip().pipe(map((trip) => (trip ? trip.members : [])));
  }

  // Add new expense
  async addExpense(expense: Omit<Expense, 'id' | 'date'>): Promise<void> {
    const currentTrip = await firstValueFrom(this.firestoreService.getCurrentTrip());
    const newExpense = {
      ...expense,
      tripId: currentTrip?.id || undefined,
    };

    await this.firestoreService.addExpense(newExpense);
    this.calculateSplits();
  }

  // Add new member (this will add to current trip if one is selected)
  async addMember(name: string): Promise<void> {
    const currentTrip = await firstValueFrom(this.firestoreService.getCurrentTrip());

    if (currentTrip) {
      // Add to current trip
      const updatedMembers = [...currentTrip.members, name];
      await this.firestoreService.updateTrip(currentTrip.id, { members: updatedMembers });
    } else {
      // Add to general group members
      if (!this.groupMembers.includes(name)) {
        this.groupMembers.push(name);
        this.membersSubject.next([...this.groupMembers]);
      }
    }
  }

  // Remove member
  async removeMember(name: string): Promise<void> {
    const currentTrip = await firstValueFrom(this.firestoreService.getCurrentTrip());

    if (currentTrip) {
      // Remove from current trip
      const updatedMembers = currentTrip.members.filter((member) => member !== name);
      await this.firestoreService.updateTrip(currentTrip.id, { members: updatedMembers });
    } else {
      // Remove from general group members
      this.groupMembers = this.groupMembers.filter((member) => member !== name);
      this.membersSubject.next([...this.groupMembers]);
    }

    // Remove member from existing expenses
    const expenses = await firstValueFrom(this.firestoreService.getExpenses());
    if (expenses) {
      for (const expense of expenses) {
        const updatedSplitBetween = expense.splitBetween.filter((member) => member !== name);
        if (updatedSplitBetween.length !== expense.splitBetween.length) {
          await this.firestoreService.updateExpense(expense.id, {
            splitBetween: updatedSplitBetween,
          });
        }
      }
    }

    this.calculateSplits();
  }

  // Update expense
  async updateExpense(id: string, updates: Partial<Expense>): Promise<void> {
    await this.firestoreService.updateExpense(id, updates);
    this.calculateSplits();
  }

  // Delete expense
  async deleteExpense(id: string): Promise<void> {
    await this.firestoreService.deleteExpense(id);
    this.calculateSplits();
  }

  // Calculate splits
  private async calculateSplits(): Promise<void> {
    const personTotals = new Map<string, { paid: number; owed: number }>();

    // Initialize totals for all members
    this.groupMembers.forEach((member) => {
      personTotals.set(member, { paid: 0, owed: 0 });
    });

    // Calculate totals
    const expenses = await firstValueFrom(this.firestoreService.getExpenses());
    if (expenses) {
      expenses.forEach((expense) => {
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
    }

    // Calculate final balances
    const results: SplitResult[] = [];
    personTotals.forEach((totals, person) => {
      const balance = totals.paid - totals.owed;
      if (balance !== 0) {
        results.push({
          person,
          amount: Math.abs(balance),
          type: balance > 0 ? 'owed' : 'owes',
        });
      }
    });

    this.splitResultsSubject.next(results);
  }

  // Get total expenses
  async getTotalExpenses(): Promise<number> {
    const expenses = await firstValueFrom(this.firestoreService.getExpenses());
    return expenses ? expenses.reduce((total, expense) => total + expense.amount, 0) : 0;
  }

  // Get expenses by person
  async getExpensesByPerson(person: string): Promise<Expense[]> {
    const expenses = await firstValueFrom(this.firestoreService.getExpenses());
    return expenses
      ? expenses.filter(
          (expense) => expense.paidBy === person || expense.splitBetween.includes(person)
        )
      : [];
  }

  // Get expenses for current trip
  getExpensesForCurrentTrip(): Observable<Expense[]> {
    return combineLatest([
      this.firestoreService.getExpenses(),
      this.firestoreService.getCurrentTrip(),
    ]).pipe(
      map(([expenses, currentTrip]) => {
        if (currentTrip) {
          return expenses.filter((expense) => expense.tripId === currentTrip.id);
        }
        return expenses;
      })
    );
  }
}
