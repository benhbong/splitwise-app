import { Injectable } from '@angular/core';
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  query,
  orderBy,
  onSnapshot,
  DocumentData,
  QueryDocumentSnapshot,
  Timestamp,
  disableNetwork,
  enableNetwork,
} from 'firebase/firestore';
import { Observable, BehaviorSubject } from 'rxjs';
import { db } from '../firebase/firebase.config';
import { Expense, Trip } from '../models/expense';

@Injectable({
  providedIn: 'root',
})
export class FirestoreService {
  private expensesSubject = new BehaviorSubject<Expense[]>([]);
  private tripsSubject = new BehaviorSubject<Trip[]>([]);

  constructor() {
    this.initializeData();
  }

  private async initializeData(): Promise<void> {
    try {
      await this.loadExpenses();
      await this.loadTrips();
      console.log('Firestore data loaded successfully');
    } catch (error) {
      console.error('Error initializing Firestore data:', error);
      // Use localStorage as fallback
      this.loadFromLocalStorage();
    }
  }

  private async loadExpenses(): Promise<void> {
    try {
      const expensesQuery = query(collection(db, 'expenses'), orderBy('date', 'desc'));
      const snapshot = await getDocs(expensesQuery);
      const expenses: Expense[] = [];

      snapshot.forEach((doc) => {
        const data = doc.data();
        expenses.push({
          id: doc.id,
          description: data['description'],
          amount: data['amount'],
          paidBy: data['paidBy'],
          splitBetween: data['splitBetween'],
          date: data['date'].toDate(),
          tripId: data['tripId'] || null,
        });
      });

      this.expensesSubject.next(expenses);
    } catch (error) {
      console.error('Error loading expenses:', error);
      throw error;
    }
  }

  private async loadTrips(): Promise<void> {
    try {
      const tripsQuery = query(collection(db, 'trips'), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(tripsQuery);
      const trips: Trip[] = [];

      snapshot.forEach((doc) => {
        const data = doc.data();
        trips.push({
          id: doc.id,
          name: data['name'],
          description: data['description'] || '',
          members: data['members'],
          createdAt: data['createdAt'].toDate(),
          isActive: data['isActive'],
        });
      });

      this.tripsSubject.next(trips);
    } catch (error) {
      console.error('Error loading trips:', error);
      throw error;
    }
  }

  private loadFromLocalStorage(): void {
    try {
      const expensesData = localStorage.getItem('splitwise-expenses');
      const tripsData = localStorage.getItem('splitwise-trips');

      if (expensesData) {
        const expenses = JSON.parse(expensesData);
        this.expensesSubject.next(expenses);
      }

      if (tripsData) {
        const trips = JSON.parse(tripsData);
        this.tripsSubject.next(trips);
      }

      console.log('Loaded data from localStorage as fallback');
    } catch (error) {
      console.error('Error loading from localStorage:', error);
    }
  }

  // Expense operations
  getExpenses(): Observable<Expense[]> {
    return this.expensesSubject.asObservable();
  }

  async addExpense(expense: Omit<Expense, 'id' | 'date'>): Promise<void> {
    try {
      await addDoc(collection(db, 'expenses'), {
        ...expense,
        date: Timestamp.now(),
      });
      // Reload expenses after adding
      await this.loadExpenses();
    } catch (error) {
      console.error('Error adding expense:', error);
      throw error;
    }
  }

  async updateExpense(id: string, updates: Partial<Expense>): Promise<void> {
    try {
      const expenseRef = doc(db, 'expenses', id);
      await updateDoc(expenseRef, updates);
      // Reload expenses after updating
      await this.loadExpenses();
    } catch (error) {
      console.error('Error updating expense:', error);
      throw error;
    }
  }

  async deleteExpense(id: string): Promise<void> {
    try {
      const expenseRef = doc(db, 'expenses', id);
      await deleteDoc(expenseRef);
      // Reload expenses after deleting
      await this.loadExpenses();
    } catch (error) {
      console.error('Error deleting expense:', error);
      throw error;
    }
  }

  // Trip operations
  getTrips(): Observable<Trip[]> {
    return this.tripsSubject.asObservable();
  }

  async addTrip(trip: Omit<Trip, 'id' | 'createdAt'>): Promise<void> {
    try {
      await addDoc(collection(db, 'trips'), {
        ...trip,
        createdAt: Timestamp.now(),
        isActive: true,
      });
      // Reload trips after adding
      await this.loadTrips();
    } catch (error) {
      console.error('Error adding trip:', error);
      throw error;
    }
  }

  async updateTrip(id: string, updates: Partial<Trip>): Promise<void> {
    try {
      const tripRef = doc(db, 'trips', id);
      await updateDoc(tripRef, updates);
      // Reload trips after updating
      await this.loadTrips();
    } catch (error) {
      console.error('Error updating trip:', error);
      throw error;
    }
  }

  async deleteTrip(id: string): Promise<void> {
    try {
      const tripRef = doc(db, 'trips', id);
      await deleteDoc(tripRef);
      // Reload trips after deleting
      await this.loadTrips();
    } catch (error) {
      console.error('Error deleting trip:', error);
      throw error;
    }
  }

  // Current trip management
  async setCurrentTrip(tripId: string): Promise<void> {
    try {
      // First, set all trips to inactive
      const trips = this.tripsSubject.value;
      const updatePromises = trips.map((trip) =>
        updateDoc(doc(db, 'trips', trip.id), { isActive: false })
      );
      await Promise.all(updatePromises);

      // Then set the selected trip to active
      await updateDoc(doc(db, 'trips', tripId), { isActive: true });

      // Reload trips after updating
      await this.loadTrips();
    } catch (error) {
      console.error('Error setting current trip:', error);
      throw error;
    }
  }

  getCurrentTrip(): Observable<Trip | null> {
    return new Observable((observer) => {
      this.tripsSubject.subscribe((trips) => {
        const currentTrip = trips.find((trip) => trip.isActive) || null;
        observer.next(currentTrip);
      });
    });
  }

  // Utility methods
  getTripById(id: string): Trip | undefined {
    return this.tripsSubject.value.find((trip) => trip.id === id);
  }

  getExpensesForTrip(tripId: string): Observable<Expense[]> {
    return new Observable((observer) => {
      this.expensesSubject.subscribe((expenses) => {
        const tripExpenses = expenses.filter((expense) => expense.tripId === tripId);
        observer.next(tripExpenses);
      });
    });
  }
}
