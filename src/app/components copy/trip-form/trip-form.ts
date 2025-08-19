import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule,
  FormsModule,
} from '@angular/forms';
import { TripService } from '../../services/trip';
import { Router } from '@angular/router';

@Component({
  selector: 'app-trip-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './trip-form.html',
  styleUrl: './trip-form.scss',
})
export class TripFormComponent implements OnInit {
  tripForm!: FormGroup;
  members: string[] = [];
  newMemberName: string = '';
  trips: any[] = [];
  currentTrip: any = null;
  isEditMode: boolean = false;
  editingTripId: string | null = null;

  constructor(private fb: FormBuilder, private tripService: TripService, private router: Router) {}

  ngOnInit(): void {
    this.initForm();
    this.loadTrips();
    this.loadCurrentTrip();
  }

  private initForm(): void {
    this.tripForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      description: [''],
      members: [[], [Validators.required, Validators.minLength(1)]],
    });
  }

  private loadTrips(): void {
    this.tripService.getTrips().subscribe((trips) => {
      this.trips = trips;
    });
  }

  private loadCurrentTrip(): void {
    this.tripService.getCurrentTrip().subscribe((trip) => {
      this.currentTrip = trip;
    });
  }

  async onSubmit(): Promise<void> {
    if (this.tripForm.valid) {
      const formValue = this.tripForm.value;

      try {
        if (this.isEditMode && this.editingTripId) {
          // Update existing trip
          await this.tripService.updateTrip(this.editingTripId, {
            name: formValue.name,
            description: formValue.description,
            members: formValue.members,
          });
          this.cancelEdit();
        } else {
          // Create new trip
          await this.tripService.createTrip({
            name: formValue.name,
            description: formValue.description,
            members: formValue.members,
          });
        }

        // Reset form
        this.resetForm();
      } catch (error) {
        console.error('Error saving trip:', error);
        // You can add user notification here
      }
    }
  }

  // Method to start editing a trip
  editTrip(trip: any): void {
    this.isEditMode = true;
    this.editingTripId = trip.id;
    this.members = [...trip.members];
    this.tripForm.patchValue({
      name: trip.name,
      description: trip.description || '',
      members: trip.members,
    });
  }

  // Method to cancel editing
  cancelEdit(): void {
    this.isEditMode = false;
    this.editingTripId = null;
    this.resetForm();
  }

  // Method to reset form
  private resetForm(): void {
    this.tripForm.reset();
    this.members = [];
  }

  addMember(): void {
    if (this.newMemberName.trim() && !this.members.includes(this.newMemberName.trim())) {
      this.members.push(this.newMemberName.trim());
      this.tripForm.patchValue({ members: [...this.members] });
      this.newMemberName = '';
    }
  }

  removeMember(member: string): void {
    this.members = this.members.filter((m) => m !== member);
    this.tripForm.patchValue({ members: [...this.members] });
  }

  async selectTrip(trip: any): Promise<void> {
    try {
      await this.tripService.setCurrentTrip(trip.id);
    } catch (error) {
      console.error('Error selecting trip:', error);
    }
  }

  async deleteTrip(tripId: string): Promise<void> {
    if (confirm('Are you sure you want to delete this trip? This action cannot be undone.')) {
      try {
        await this.tripService.deleteTrip(tripId);
      } catch (error) {
        console.error('Error deleting trip:', error);
      }
    }
  }

  goToExpenseForm(): void {
    this.router.navigate(['/dashboard']);
  }

  isCurrentTrip(trip: any): boolean {
    return this.currentTrip?.id === trip.id;
  }
}
