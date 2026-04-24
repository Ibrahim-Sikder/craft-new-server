/* eslint-disable @typescript-eslint/no-explicit-any */
import mongoose from 'mongoose';
import { FeeCategory } from '../app/modules/feeCategory/model';
import { Fees } from '../app/modules/fees/model';
import { Student } from '../app/modules/student/student.model';
import { MealAttendance } from '../app/modules/mealAttendance/model';
const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
];

class FeeGeneratorService {
    private getCurrentAcademicYear(): string {
        const currentYear = new Date().getFullYear();
        return `${currentYear}-${currentYear + 1}`;
    }

    private getCurrentMonth(): string {
        return MONTHS[new Date().getMonth()];
    }

    private getMonthIndex(monthName: string): number {
        return MONTHS.indexOf(monthName);
    }

    private async getStudentFeeCategory(className: string, category: string): Promise<any> {
        let feeCategory = await FeeCategory.findOne({
            className: { $regex: new RegExp(`^${className}$`, 'i') },
            categoryName: category
        });

        if (!feeCategory) {
            feeCategory = await FeeCategory.findOne({
                className: { $regex: new RegExp(className, 'i') },
                categoryName: category
            });
        }

        return feeCategory;
    }

    /**
     * Generate admission fee for a new student (only once)
     */
    async generateAdmissionFeeIfNotExists(
        studentId: mongoose.Types.ObjectId,
        className: string,
        category: string,
        academicYear: string
    ): Promise<any> {
        const existingFee = await Fees.findOne({
            student: studentId,
            feeType: 'Admission Fee',
            academicYear: academicYear
        });

        if (existingFee) return existingFee;

        const feeCategory = await this.getStudentFeeCategory(className, category);
        if (!feeCategory) {
            console.log(`No fee category found for ${className} - ${category}`);
            return null;
        }

        const admissionFeeItem = feeCategory.feeItems.find(
            (item: any) => item.feeType === 'Admission Fee'
        );

        if (!admissionFeeItem) {
            console.log(`No admission fee found for ${className} - ${category}`);
            return null;
        }

        const admissionFee = new Fees({
            student: studentId,
            class: className,
            month: 'Admission',
            academicYear: academicYear,
            amount: admissionFeeItem.amount,
            paidAmount: 0,
            advanceUsed: 0,
            dueAmount: admissionFeeItem.amount,
            discount: 0,
            waiver: 0,
            feeType: 'Admission Fee',
            status: 'unpaid',
            isCurrentMonth: false,
            dueDate: new Date()
        });

        await admissionFee.save();
        console.log(`✅ Admission fee generated for student ${studentId}: ${admissionFeeItem.amount} TK`);
        return admissionFee;
    }

    /**
     * Generate monthly fees for a specific student
     */
    async generateMonthlyFeeForStudent(
        studentId: mongoose.Types.ObjectId,
        className: string,
        category: string,
        month: string,
        academicYear: string
    ): Promise<any> {
        // Check if fee already exists
        const existingFee = await Fees.findOne({
            student: studentId,
            month: month,
            academicYear: academicYear,
            feeType: { $ne: 'Admission Fee' }
        });

        if (existingFee) {
            console.log(`⚠️ Fee already exists for student ${studentId} in ${month} ${academicYear}`);
            return existingFee;
        }

        const feeCategory = await this.getStudentFeeCategory(className, category);
        if (!feeCategory) {
            console.log(`❌ No fee category found for ${className} - ${category}`);
            return null;
        }

        // Filter out admission fee for monthly fees
        const feeItems = feeCategory.feeItems.filter(
            (item: any) => item.feeType !== 'Admission Fee'
        );

        if (feeItems.length === 0) {
            console.log(`❌ No monthly fee items found for ${className} - ${category}`);
            return null;
        }

        // Calculate total amount
        let totalAmount = 0;
        const feeBreakdown = [];
        for (const item of feeItems) {
            totalAmount += item.amount;
            feeBreakdown.push({ feeType: item.feeType, amount: item.amount });
        }

        // Get student's advance balance
        const student = await Student.findById(studentId);
        let advanceBalance = student?.advanceBalance || 0;
        let advanceUsed = 0;
        let dueAmount = totalAmount;

        if (advanceBalance > 0) {
            advanceUsed = Math.min(advanceBalance, totalAmount);
            dueAmount = totalAmount - advanceUsed;
        }

        const monthlyFee = new Fees({
            student: studentId,
            class: className,
            month: month,
            academicYear: academicYear,
            amount: totalAmount,
            paidAmount: 0,
            advanceUsed: advanceUsed,
            dueAmount: dueAmount,
            discount: 0,
            waiver: 0,
            feeType: 'Monthly Package',
            status: dueAmount <= 0 ? 'paid' : 'unpaid',
            isCurrentMonth: true,
            dueDate: new Date(`${month} 10, ${academicYear.split('-')[0]}`)
        });

        await monthlyFee.save();

        if (advanceUsed > 0) {
            await Student.findByIdAndUpdate(studentId, {
                $inc: { advanceBalance: -advanceUsed }
            });
        }

        console.log(`✅ Monthly fee generated for student ${studentId}: ${totalAmount} TK (Advance used: ${advanceUsed} TK)`);

        return { fee: monthlyFee, feeBreakdown, advanceUsed, dueAmount };
    }

    /**
     * Process meal adjustment for a student at month end
     */
    async processMealAdjustmentForStudent(
        studentId: mongoose.Types.ObjectId,
        month: string,
        academicYear: string
    ): Promise<any> {
        const student = await Student.findById(studentId);
        if (!student) throw new Error('Student not found');

        // Only process for students with meal plan
        if (!['Residential', 'Day Care'].includes(student.category || '')) {
            return { skipped: true, reason: 'No meal plan' };
        }

        const mealAttendances = await MealAttendance.find({
            student: studentId,
            month: month,
            academicYear: academicYear
        });

        let totalMeals = 0;
        for (const attendance of mealAttendances) {
            totalMeals += attendance.totalMeals;
        }

        const feeCategory = await this.getStudentFeeCategory(
            student.class || '',
            student.category || 'Residential'
        );

        const mealFeeItem = feeCategory?.feeItems.find(
            (item: any) => item.feeType === 'Meal Fee'
        );

        const monthlyMealFee = mealFeeItem?.amount || 5000;
        const perMealCost = student.mealRatePerDay || 55;

        const actualMealCharge = totalMeals * perMealCost;
        const mealAdvanceAdjustment = monthlyMealFee - actualMealCharge;

        const feeRecord = await Fees.findOne({
            student: studentId,
            month: month,
            academicYear: academicYear
        });

        if (feeRecord) {
            feeRecord.totalMealsInMonth = totalMeals;
            feeRecord.actualMealCharge = actualMealCharge;
            feeRecord.mealAdvanceAdjustment = mealAdvanceAdjustment;

            const baseAmount = feeRecord.amount - (feeRecord.actualMealCharge || 0);
            feeRecord.amount = baseAmount + actualMealCharge;
            feeRecord.dueAmount = feeRecord.amount - feeRecord.paidAmount - feeRecord.advanceUsed;

            await feeRecord.save();
        }

        if (mealAdvanceAdjustment !== 0) {
            await Student.findByIdAndUpdate(studentId, {
                $inc: { advanceBalance: mealAdvanceAdjustment }
            });
        }

        console.log(`🍽️ Meal adjustment for ${student.name}: ${totalMeals} meals, Adjustment: ${mealAdvanceAdjustment} TK`);

        return {
            studentId,
            studentName: student.name,
            totalMeals,
            monthlyMealFee,
            actualMealCharge,
            mealAdvanceAdjustment
        };
    }

    /**
     * Generate fees for ALL students (Main Cron Job Function)
     */
    async generateFeesForAllStudents(month?: string, academicYear?: string): Promise<any> {
        const targetMonth = month || this.getCurrentMonth();
        const targetYear = academicYear || this.getCurrentAcademicYear();

        console.log(`\n🚀 Starting fee generation for ${targetMonth} ${targetYear}...`);

        const students = await Student.find({
            admissionStatus: 'enrolled',
            status: 'active'
        });

        let generated = 0;
        let skipped = 0;
        let errors = 0;

        for (const student of students) {
            try {
                let className = student.class || '';

                if (!className && student.className && student.className.length > 0) {
                    const classDoc = await student.className[0];
                    className = classDoc?.className || '';
                }

                if (!className) {
                    skipped++;
                    continue;
                }

                const existingFee = await Fees.findOne({
                    student: student._id,
                    month: targetMonth,
                    academicYear: targetYear,
                    feeType: { $ne: 'Admission Fee' }
                });

                if (existingFee) {
                    skipped++;
                    continue;
                }

                const result = await this.generateMonthlyFeeForStudent(
                    student._id,
                    className,
                    student.category || 'Residential',
                    targetMonth,
                    targetYear
                );

                if (result) generated++;
                else skipped++;

            } catch (error) {
                console.error(`Error generating fee for student ${student._id}:`, error);
                errors++;
            }
        }

        console.log(`📊 Fee generation completed: Generated=${generated}, Skipped=${skipped}, Errors=${errors}`);

        return { success: true, stats: { generated, skipped, errors, month: targetMonth, academicYear: targetYear } };
    }

    /**
     * Process meal adjustments for ALL students (Month End Cron Job)
     */
    async processAllMealAdjustments(month?: string, academicYear?: string): Promise<any> {
        const targetMonth = month || this.getCurrentMonth();
        const targetYear = academicYear || this.getCurrentAcademicYear();

        console.log(`\n🍽️ Starting meal adjustments for ${targetMonth} ${targetYear}...`);

        const students = await Student.find({
            admissionStatus: 'enrolled',
            status: 'active',
            category: { $in: ['Residential', 'Day Care'] }
        });

        let processed = 0;
        let skipped = 0;
        let errors = 0;

        for (const student of students) {
            try {
                const result = await this.processMealAdjustmentForStudent(
                    student._id,
                    targetMonth,
                    targetYear
                );

                if (result.skipped) skipped++;
                else processed++;

            } catch (error) {
                console.error(`Error processing meal for student ${student._id}:`, error);
                errors++;
            }
        }

        console.log(`📊 Meal adjustments completed: Processed=${processed}, Skipped=${skipped}, Errors=${errors}`);

        return { success: true, stats: { processed, skipped, errors, month: targetMonth, academicYear: targetYear } };
    }

    /**
     * Generate next month's fees (called by cron job on 1st day)
     */
    async generateNextMonthFees(): Promise<any> {
        const currentDate = new Date();
        let nextMonthIndex = currentDate.getMonth() + 1;
        let year = currentDate.getFullYear();

        if (nextMonthIndex >= 12) {
            nextMonthIndex = 0;
            year++;
        }

        const nextMonth = MONTHS[nextMonthIndex];
        const nextAcademicYear = `${year}-${year + 1}`;

        console.log(`\n📅 Generating fees for next month: ${nextMonth} ${nextAcademicYear}`);
        return await this.generateFeesForAllStudents(nextMonth, nextAcademicYear);
    }

    /**
     * Process previous month's meal adjustments (called by cron job on last day)
     */
    async processPreviousMonthMealAdjustments(): Promise<any> {
        const currentDate = new Date();
        let previousMonthIndex = currentDate.getMonth() - 1;
        let year = currentDate.getFullYear();

        if (previousMonthIndex < 0) {
            previousMonthIndex = 11;
            year--;
        }

        const previousMonth = MONTHS[previousMonthIndex];
        const academicYear = `${year}-${year + 1}`;

        console.log(`\n📅 Processing meal adjustments for previous month: ${previousMonth} ${academicYear}`);
        return await this.processAllMealAdjustments(previousMonth, academicYear);
    }

    /**
     * Generate fees for a new student (called after enrollment)
     */
    async generateNewStudentFees(
        studentId: mongoose.Types.ObjectId,
        className: string,
        category: string
    ): Promise<any> {
        const academicYear = this.getCurrentAcademicYear();
        const currentMonth = this.getCurrentMonth();

        console.log(`\n🎓 Generating fees for new student ${studentId}...`);

        await this.generateAdmissionFeeIfNotExists(studentId, className, category, academicYear);

        const result = await this.generateMonthlyFeeForStudent(
            studentId,
            className,
            category,
            currentMonth,
            academicYear
        );

        console.log(`✅ New student fees generated successfully`);
        return result;
    }
}

export const feeGeneratorService = new FeeGeneratorService();