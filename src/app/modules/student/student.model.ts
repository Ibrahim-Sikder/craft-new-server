import { model, Schema } from 'mongoose';
import { IStudent, IMealRecord } from './student.interface';

const mealRecordSchema = new Schema<IMealRecord>({
  date: { type: Date, required: true },
  breakfast: { type: Boolean, default: false },
  lunch: { type: Boolean, default: false },
  dinner: { type: Boolean, default: false },
  totalMeals: { type: Number, default: 0 },
});

const studentSchema = new Schema<IStudent>(
  {
    // Core identifiers
    studentId: { type: String, unique: true, sparse: true },
    smartIdCard: { type: String },
    applicationId: { type: String, unique: true, sparse: true },
    academicYear: { type: String },

    // Student personal info
    name: { type: String, required: true },
    nameBangla: { type: String },
    email: { type: String, lowercase: true },
    studentDepartment: {
      type: String,
      enum: ['hifz', 'academic'],
      required: true
    },
    birthDate: { type: String },
    birthRegistrationNo: { type: String },
    age: { type: Number },
    gender: {
      type: String,
      enum: ['male', 'female', 'other']
    },
    mobile: { type: String },
    bloodGroup: { type: String },
    studentPhoto: { type: String },
    nationality: { type: String },
    nidBirth: { type: String },

    // Academic details
    department: { type: String },
    class: { type: String },
    session: { type: String },
    className: [{ type: Schema.Types.ObjectId, ref: 'Class' }],
    section: [{ type: String }],
    batch: { type: String },
    activeSession: [{ type: String }],
    studentClassRoll: { type: String },
    studentType: { type: String },
    status: {
      type: String,
      enum: ['active', 'inactive', 'graduated', 'transferred'],
      default: 'active'
    },
    category: {
      type: String,
      enum: ['Residential', 'Non-Residential', 'Day Care', 'Day Care One Meal', 'Non-Residential One Meal']
    },

    // Financial
    advanceBalance: { type: Number, default: 0 },
    fees: [{ type: Schema.Types.ObjectId, ref: 'Fees' }],
    payments: [{ type: Schema.Types.ObjectId, ref: 'Payment' }],
    receipts: [{ type: Schema.Types.ObjectId, ref: 'Receipt' }],

    // Parent/Guardian
    parentInfo: {
      father: {
        nameBangla: { type: String },
        nameEnglish: { type: String },
        profession: { type: String },
        education: { type: String },
        mobile: { type: String },
        whatsapp: { type: String },
      },
      mother: {
        nameBangla: { type: String },
        nameEnglish: { type: String },
        profession: { type: String },
        education: { type: String },
        mobile: { type: String },
        whatsapp: { type: String },
      },
      guardian: {
        nameBangla: { type: String },
        nameEnglish: { type: String },
        relation: { type: String },
        mobile: { type: String },
        whatsapp: { type: String },
        profession: { type: String },
        address: { type: String },
      },
    },

    // Addresses
    presentAddress: {
      village: { type: String },
      postOffice: { type: String },
      postCode: { type: String },
      policeStation: { type: String },
      district: { type: String },
    },
    permanentAddress: {
      village: { type: String },
      postOffice: { type: String },
      postCode: { type: String },
      policeStation: { type: String },
      district: { type: String },
    },
    sameAsPermanent: { type: Boolean, default: false },

    // Documents
    documents: {
      birthCertificate: { type: Boolean, default: false },
      transferCertificate: { type: Boolean, default: false },
      characterCertificate: { type: Boolean, default: false },
      markSheet: { type: Boolean, default: false },
      photographs: { type: Boolean, default: false },
    },

    // Previous school
    previousSchool: {
      institution: { type: String },
      address: { type: String },
    },

    // Academic background
    academicInfo: {
      previousSchool: { type: String },
      previousClass: { type: String },
      gpa: { type: String },
    },

    // Family environment
    familyEnvironment: {
      halalIncome: { type: String },
      parentsPrayer: { type: String },
      addiction: { type: String },
      tv: { type: String },
      quranRecitation: { type: String },
      purdah: { type: String },
    },

    // Behavior & skills
    behaviorSkills: {
      mobileUsage: { type: String },
      generalBehavior: { type: String },
      obedience: { type: String },
      elderBehavior: { type: String },
      youngerBehavior: { type: String },
      lyingStubbornness: { type: String },
      studyInterest: { type: String },
      religiousInterest: { type: String },
      angerControl: { type: String },
    },

    // Terms acceptance
    termsAccepted: { type: Boolean },

    // Admission specific status
    admissionStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'enrolled'],
      default: 'pending',
    },

    // User reference
    user: [{ type: Schema.Types.ObjectId, ref: 'User' }],

    // Meal related fields
    mealRatePerDay: { type: Number, default: 55 },
    totalMealDays: { type: Number, default: 0 },
    currentMonthMeals: {
      month: { type: String },
      mealRecords: [mealRecordSchema],
    },
  },
  { timestamps: true }
);

// Indexes for better query performance
studentSchema.index({ studentId: 1 });
studentSchema.index({ email: 1 });
studentSchema.index({ mobile: 1 });
studentSchema.index({ class: 1, category: 1 });
studentSchema.index({ activeSession: 1 });
studentSchema.index({ admissionStatus: 1 });
studentSchema.index({ 'currentMonthMeals.month': 1 });

// Pre-save middleware to calculate age from birthDate
studentSchema.pre('save', function (next) {
  if (this.birthDate) {
    const birthDate = new Date(this.birthDate);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    this.age = age;
  }
  next();
});

export const Student = model<IStudent>('Student', studentSchema);