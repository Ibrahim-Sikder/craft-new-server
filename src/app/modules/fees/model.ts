import { Schema, Types, model } from 'mongoose';
import { IFees, ILateFeeCustomization } from './interface';

const lateFeeCustomizationSchema = new Schema<ILateFeeCustomization>({
  previousAmount: { type: Number, required: true },
  newAmount: { type: Number, required: true },
  reason: { type: String, required: true },
  customizedBy: { type: String, required: true },
  customizedAt: { type: Date, default: Date.now },
  notes: { type: String },
});

const FeesSchema = new Schema<IFees>(
  {
    // Core fields
    student: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    enrollment: { type: Schema.Types.ObjectId, ref: 'Enrollment' },
    class: { type: String, required: true },
    month: { type: String, required: true },
    academicYear: { type: String, required: true },

    // Fee calculation fields
    amount: { type: Number, required: true, min: 0 },
    paidAmount: { type: Number, default: 0, min: 0 },
    advanceUsed: { type: Number, default: 0, min: 0 },
    dueAmount: { type: Number, default: 0 },
    discount: { type: Number, default: 0, min: 0 },
    waiver: { type: Number, default: 0, min: 0 },
    feeType: { type: String },

    // Status
    status: {
      type: String,
      enum: ['paid', 'partial', 'unpaid'],
      default: 'unpaid',
    },
    isCurrentMonth: { type: Boolean, default: false },

    // Payment info
    paymentMethod: { type: String, enum: ['cash', 'bkash', 'bank', 'online'] },
    transactionId: { type: String },
    receiptNo: { type: String },
    paymentDate: { type: Date },

    // Late fee fields
    dueDate: { type: Date },
    lateFeePerDay: { type: Number, default: 100 },
    lateFeeCalculated: { type: Number, default: 0 },
    lateFeeDays: { type: Number, default: 0 },
    lateFeeAmount: { type: Number, default: 0 },
    lateFeeApplied: { type: Boolean, default: false },
    lateFeeAppliedDate: { type: Date },
    lastLateFeeCalculation: { type: Date },
    totalLateFeePaid: { type: Number, default: 0 },

    // Late fee customization
    lateFeeCustomized: { type: Boolean, default: false },
    lateFeeCustomizations: [lateFeeCustomizationSchema],

    // For tracking late fee records
    isLateFeeRecord: { type: Boolean, default: false },
    originalFeeId: { type: Schema.Types.ObjectId, ref: 'Fees' },
    monthsOverdue: { type: Number, default: 0 },
    daysOverdue: { type: Number, default: 0 },

    // Last payment info
    lastPaymentDate: { type: Date },
    lastPaymentAmount: { type: Number },

    // Meal related fields
    mealRecords: { type: Schema.Types.ObjectId, ref: 'MealAttendance' },
    totalMealsInMonth: { type: Number, default: 0 },
    actualMealCharge: { type: Number, default: 0 },
    mealAdvanceAdjustment: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Indexes for better query performance
FeesSchema.index({ student: 1, month: 1, academicYear: 1 }, { unique: true });
FeesSchema.index({ dueDate: 1 });
FeesSchema.index({ status: 1 });
FeesSchema.index({ isLateFeeRecord: 1 });
FeesSchema.index({ originalFeeId: 1 });
FeesSchema.index({ class: 1, month: 1 });
FeesSchema.index({ academicYear: 1, isCurrentMonth: 1 });

// Pre-save middleware to calculate due amount
FeesSchema.pre('save', function (next) {
  // Calculate due amount
  this.dueAmount = this.amount - this.paidAmount - this.advanceUsed - this.discount - this.waiver;

  // Update status based on due amount
  if (this.dueAmount <= 0) {
    this.status = 'paid';
  } else if (this.paidAmount > 0 || this.advanceUsed > 0) {
    this.status = 'partial';
  } else {
    this.status = 'unpaid';
  }

  // Calculate late fee days if due date is passed
  if (this.dueDate && this.dueAmount > 0 && this.status !== 'paid') {
    const today = new Date();
    if (today > this.dueDate) {
      this.lateFeeDays = Math.ceil((today.getTime() - this.dueDate.getTime()) / (1000 * 60 * 60 * 24));
      this.lateFeeCalculated = this.lateFeeDays * this.lateFeePerDay;

      // Only apply late fee if not customized
      if (!this.lateFeeCustomized) {
        this.lateFeeAmount = this.lateFeeCalculated;
      }
    }
  }

  next();
});

// Static method to calculate fee with meal adjustment
FeesSchema.statics.calculateFeeWithMealAdjustment = async function (
  studentId: Types.ObjectId,
  month: string,
  academicYear: string,
  baseAmount: number,
  totalMealsTaken: number,
  monthlyMealFee: number,
  perMealCost: number
) {
  const actualMealCharge = totalMealsTaken * perMealCost;
  const mealAdvanceAdjustment = monthlyMealFee - actualMealCharge;
  const totalAmount = baseAmount + actualMealCharge;

  return {
    baseAmount,
    actualMealCharge,
    mealAdvanceAdjustment,
    totalAmount,
  };
};

export const Fees = model<IFees>('Fees', FeesSchema);