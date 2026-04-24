/* eslint-disable @typescript-eslint/no-explicit-any */
import { Document, Types } from 'mongoose';

export type Gender = 'male' | 'female' | 'other';
export type StudentStatus = 'active' | 'inactive' | 'graduated' | 'transferred';
export type AdmissionStatus = 'pending' | 'approved' | 'rejected' | 'enrolled';
export type StudentDepartment = 'hifz' | 'academic';
export type StudentCategory = 'Residential' | 'Non-Residential' | 'Day Care' | 'Day Care One Meal' | 'Non-Residential One Meal';

export interface IGuardianInfo {
  nameBangla?: string;
  nameEnglish?: string;
  profession?: string;
  education?: string;
  mobile?: string;
  whatsapp?: string;
}

export interface IAddress {
  village?: string;
  postOffice?: string;
  postCode?: string;
  policeStation?: string;
  district?: string;
}

export interface IDocuments {
  birthCertificate?: boolean;
  transferCertificate?: boolean;
  characterCertificate?: boolean;
  markSheet?: boolean;
  photographs?: boolean;
}

export interface IPreviousSchool {
  institution?: string;
  address?: string;
}

export interface IAcademicInfo {
  previousSchool?: string;
  previousClass?: string;
  gpa?: string;
}

export interface IFamilyEnvironment {
  halalIncome?: string;
  parentsPrayer?: string;
  addiction?: string;
  tv?: string;
  quranRecitation?: string;
  purdah?: string;
}

export interface IBehaviorSkills {
  mobileUsage?: string;
  generalBehavior?: string;
  obedience?: string;
  elderBehavior?: string;
  youngerBehavior?: string;
  lyingStubbornness?: string;
  studyInterest?: string;
  religiousInterest?: string;
  angerControl?: string;
}

export interface IMealRecord {
  date: Date;
  breakfast: boolean;
  lunch: boolean;
  dinner: boolean;
  totalMeals: number;
}

export interface ICurrentMonthMeals {
  month: string;
  mealRecords: IMealRecord[];
}

export interface IStudent extends Document {
  _id: Types.ObjectId;

  // Core identifiers
  studentId?: string;
  smartIdCard?: string;
  applicationId?: string;
  academicYear?: string;

  // Student personal info
  name: string;
  nameBangla?: string;
  email?: string;
  studentDepartment: StudentDepartment;
  birthDate?: string;
  birthRegistrationNo?: string;
  age?: number;
  gender?: Gender;
  mobile?: string;
  bloodGroup?: string;
  studentPhoto?: string;
  nationality?: string;
  nidBirth?: string;

  // Academic details
  department?: string;
  class?: string;
  session?: string;
  className?: Types.ObjectId[] | any;
  section?: string[];
  batch?: string;
  activeSession?: string[];
  studentClassRoll?: string;
  studentType?: string;
  status?: StudentStatus;
  category?: StudentCategory;

  // Financial
  advanceBalance: number;
  fees?: Types.ObjectId[];
  payments?: Types.ObjectId[];
  receipts: Types.ObjectId[];

  // Parent/Guardian
  parentInfo?: {
    father?: IGuardianInfo;
    mother?: IGuardianInfo;
    guardian?: IGuardianInfo & { relation?: string; address?: string };
  };

  // Addresses
  presentAddress?: IAddress;
  permanentAddress?: IAddress;
  sameAsPermanent?: boolean;

  // Documents
  documents?: IDocuments;

  // Previous school
  previousSchool?: IPreviousSchool;

  // Academic background
  academicInfo?: IAcademicInfo;

  // Family environment
  familyEnvironment?: IFamilyEnvironment;

  // Behavior & skills
  behaviorSkills?: IBehaviorSkills;

  // Terms acceptance
  termsAccepted?: boolean;

  // Admission specific status
  admissionStatus?: AdmissionStatus;

  // User reference
  user?: Types.ObjectId;

  // Meal related fields
  mealRatePerDay: number;
  totalMealDays: number;
  currentMonthMeals?: ICurrentMonthMeals;

  createdAt?: Date;
  updatedAt?: Date;
}