import { Types } from 'mongoose';

export interface IMealAttendance {
  student: Types.ObjectId;
  date: Date;
  month: string; // '2025-01' format
  academicYear: string;
  breakfast: boolean;
  lunch: boolean;
  dinner: boolean;
  totalMeals: number;
  mealRate: number;
  mealCost: number;
  isHoliday: boolean;
  isAbsent: boolean;
  remarks?: string;
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
}

export interface IBulkMealAttendance {
  studentId: string;
  date: Date;
  breakfast: boolean;
  lunch: boolean;
  dinner: boolean;
}