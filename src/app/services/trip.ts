import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Trip } from '../models/expense';
import { FirestoreService } from './firestore.service';

@Injectable({
  providedIn: 'root',
})
export class TripService {
  private trips: Trip[] = [];
  private currentTrip: Trip | null = null;

  private tripsSubject = new BehaviorSubject<Trip[]>([]);
  private currentTripSubject = new BehaviorSubject<Trip | null>(null);

  constructor(private firestoreService: FirestoreService) {
    this.initializeListeners();
  }

  private initializeListeners(): void {
    // Subscribe to trips from Firestore
    this.firestoreService.getTrips().subscribe((trips) => {
      this.trips = trips;
      this.tripsSubject.next([...this.trips]);
    });

    // Subscribe to current trip from Firestore
    this.firestoreService.getCurrentTrip().subscribe((trip) => {
      this.currentTrip = trip;
      this.currentTripSubject.next(this.currentTrip);
    });
  }

  // Get observables
  getTrips(): Observable<Trip[]> {
    return this.firestoreService.getTrips();
  }

  getCurrentTrip(): Observable<Trip | null> {
    return this.firestoreService.getCurrentTrip();
  }

  // Create new trip
  async createTrip(tripData: Omit<Trip, 'id' | 'createdAt' | 'isActive'>): Promise<void> {
    await this.firestoreService.addTrip({
      ...tripData,
      isActive: true,
    });
  }

  // Set current trip
  async setCurrentTrip(tripId: string): Promise<void> {
    await this.firestoreService.setCurrentTrip(tripId);
  }

  // Get current trip
  getCurrentTripValue(): Trip | null {
    return this.currentTrip;
  }

  // Update trip
  async updateTrip(tripId: string, updates: Partial<Trip>): Promise<void> {
    await this.firestoreService.updateTrip(tripId, updates);
  }

  // Delete trip
  async deleteTrip(tripId: string): Promise<void> {
    await this.firestoreService.deleteTrip(tripId);
  }

  // Add member to trip
  async addMemberToTrip(tripId: string, memberName: string): Promise<void> {
    const trip = this.trips.find((t) => t.id === tripId);
    if (trip && !trip.members.includes(memberName)) {
      const updatedMembers = [...trip.members, memberName];
      await this.firestoreService.updateTrip(tripId, { members: updatedMembers });
    }
  }

  // Remove member from trip
  async removeMemberFromTrip(tripId: string, memberName: string): Promise<void> {
    const trip = this.trips.find((t) => t.id === tripId);
    if (trip) {
      const updatedMembers = trip.members.filter((member) => member !== memberName);
      await this.firestoreService.updateTrip(tripId, { members: updatedMembers });
    }
  }

  // Get trip by ID
  getTripById(tripId: string): Trip | undefined {
    return this.trips.find((trip) => trip.id === tripId);
  }
}
