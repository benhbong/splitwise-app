export interface Expense {
  id: string;
  description: string;
  amount: number;
  paidBy: string;
  splitBetween: string[];
  date: Date;
  tripId?: string; // Optional trip association
}

export interface Person {
  id: string;
  name: string;
  totalPaid: number;
  totalOwed: number;
}

export interface SplitResult {
  person: string;
  amount: number;
  type: 'owes' | 'owed';
}

export interface Trip {
  id: string;
  name: string;
  description?: string;
  members: string[];
  createdAt: Date;
  isActive: boolean;
}
