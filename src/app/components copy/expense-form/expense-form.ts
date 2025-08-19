import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule,
  FormsModule,
} from '@angular/forms';
import { ExpenseService } from '../../services/expense';
import { TripService } from '../../services/trip';

@Component({
  selector: 'app-expense-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './expense-form.html',
  styleUrl: './expense-form.scss',
})
export class ExpenseFormComponent implements OnInit {
  expenseForm!: FormGroup;
  members: string[] = [];
  currentTrip: any = null;
  isEditMode: boolean = false;
  editingExpenseId: string | null = null;

  constructor(
    private fb: FormBuilder,
    private expenseService: ExpenseService,
    private tripService: TripService
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.loadCurrentTrip();
    this.loadMembers();
  }

  private initForm(): void {
    this.expenseForm = this.fb.group({
      description: ['', [Validators.required, Validators.minLength(3)]],
      amount: ['', [Validators.required, Validators.min(0.01)]],
      paidBy: ['', Validators.required],
      splitBetween: [[], [Validators.required, Validators.minLength(1)]],
    });
  }

  private loadCurrentTrip(): void {
    this.tripService.getCurrentTrip().subscribe((trip) => {
      this.currentTrip = trip;
    });
  }

  private loadMembers(): void {
    this.expenseService.getMembers().subscribe((members) => {
      this.members = members;
      if (members.length > 0) {
        // Set all members as default split if there's a current trip
        const splitBetween = this.currentTrip ? [...members] : [members[0]];
        this.expenseForm.patchValue({
          paidBy: members[0],
          splitBetween: splitBetween,
        });
      }
    });
  }

  async onSubmit(): Promise<void> {
    if (this.expenseForm.valid) {
      const formValue = this.expenseForm.value;

      try {
        if (this.isEditMode && this.editingExpenseId) {
          // Update existing expense
          await this.expenseService.updateExpense(this.editingExpenseId, {
            description: formValue.description,
            amount: parseFloat(formValue.amount),
            paidBy: formValue.paidBy,
            splitBetween: formValue.splitBetween,
          });
          this.cancelEdit();
        } else {
          // Add new expense
          await this.expenseService.addExpense({
            description: formValue.description,
            amount: parseFloat(formValue.amount),
            paidBy: formValue.paidBy,
            splitBetween: formValue.splitBetween,
          });
        }

        // Reset form
        this.resetForm();
      } catch (error) {
        console.error('Error saving expense:', error);
        // You can add user notification here
      }
    }
  }

  // Method to start editing an expense
  editExpense(expense: any): void {
    this.isEditMode = true;
    this.editingExpenseId = expense.id;
    this.expenseForm.patchValue({
      description: expense.description,
      amount: expense.amount,
      paidBy: expense.paidBy,
      splitBetween: expense.splitBetween,
    });
  }

  // Method to cancel editing
  cancelEdit(): void {
    this.isEditMode = false;
    this.editingExpenseId = null;
    this.resetForm();
  }

  // Method to reset form
  private resetForm(): void {
    this.expenseForm.reset();
    if (this.members.length > 0) {
      // Set all members as default split if there's a current trip
      const splitBetween = this.currentTrip ? [...this.members] : [this.members[0]];
      this.expenseForm.patchValue({
        paidBy: this.members[0],
        splitBetween: splitBetween,
      });
    }
  }

  toggleMemberInSplit(member: string): void {
    const currentSplit = this.expenseForm.get('splitBetween')?.value || [];
    const index = currentSplit.indexOf(member);

    if (index > -1) {
      currentSplit.splice(index, 1);
    } else {
      currentSplit.push(member);
    }

    this.expenseForm.patchValue({ splitBetween: currentSplit });
  }

  isMemberInSplit(member: string): boolean {
    const currentSplit = this.expenseForm.get('splitBetween')?.value || [];
    return currentSplit.includes(member);
  }

  selectAllMembers(): void {
    this.expenseForm.patchValue({ splitBetween: [...this.members] });
  }

  clearAllMembers(): void {
    this.expenseForm.patchValue({ splitBetween: [] });
  }

  // Get current trip name for display
  getCurrentTripName(): string {
    return this.currentTrip?.name || 'No trip selected';
  }

  // Check if we're in a trip context
  isInTripContext(): boolean {
    return !!this.currentTrip;
  }
}
