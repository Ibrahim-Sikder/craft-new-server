import { Document, Types } from 'mongoose';

export type FeeStatus = 'paid' | 'partial' | 'unpaid';
export type PaymentMethod = 'cash' | 'bkash' | 'bank' | 'online';
export type FeeType =
  | 'Admission Fee'
  | 'Monthly Fee'
  | 'Tuition Fee'
  | 'Seat Rent'
  | 'Meal Fee'
  | 'Late Fee'
  | 'Exam Fee'
  | 'Library Fee'
  | 'Sports Fee';

export interface ILateFeeCustomization {
  previousAmount: number;
  newAmount: number;
  reason: string;
  customizedBy: string;
  customizedAt: Date;
  notes?: string;
}

export interface IFees extends Document {
  _id: Types.ObjectId;

  // Core fields
  student: Types.ObjectId;
  enrollment?: Types.ObjectId;
  class?: string;
  month?: string;
  academicYear: string;

  // Fee calculation fields
  amount: number;
  paidAmount: number;
  advanceUsed: number;
  dueAmount: number;
  discount: number;
  waiver: number;
  feeType?: FeeType;

  // Status
  status: FeeStatus;
  isCurrentMonth: boolean;

  // Payment info
  paymentMethod?: PaymentMethod;
  transactionId?: string;
  receiptNo?: string;
  paymentDate?: Date;

  // Late fee fields
  dueDate?: Date;
  lateFeePerDay: number;
  lateFeeCalculated: number;
  lateFeeDays: number;
  lateFeeAmount: number;
  lateFeeApplied: boolean;
  lateFeeAppliedDate?: Date;
  lastLateFeeCalculation?: Date;
  totalLateFeePaid: number;

  // Late fee customization
  lateFeeCustomized: boolean;
  lateFeeCustomizations: ILateFeeCustomization[];

  // For tracking late fee records
  isLateFeeRecord: boolean;
  originalFeeId?: Types.ObjectId;
  monthsOverdue: number;
  daysOverdue: number;

  // Last payment info
  lastPaymentDate?: Date;
  lastPaymentAmount?: number;

  // Meal related fields (for Residential students)
  mealRecords?: Types.ObjectId;
  totalMealsInMonth: number;
  actualMealCharge: number;
  mealAdvanceAdjustment: number;

  createdAt?: Date;
  updatedAt?: Date;
}

// Interface for creating fee with meal adjustment
export interface IFeeWithMealAdjustment extends IFees {
  mealRate: number;
  perMealCost: number;
  totalMealsTaken: number;
  monthlyMealFee: number;
}

// Interface for fee calculation result
export interface IFeeCalculationResult {
  baseAmount: number;
  mealCharge: number;
  totalAmount: number;
  advanceApplied: number;
  finalDue: number;
  mealAdvance: number;
}