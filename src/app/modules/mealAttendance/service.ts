/* eslint-disable @typescript-eslint/no-explicit-any */
import httpStatus from 'http-status';
import { AppError } from '../../error/AppError';
import { MealAttendance } from './model';

import moment from 'moment';
import { IBulkMealAttendance, IMealAttendance } from './interface';
import { Student } from '../student/student.model';

const createOrUpdateAttendance = async (payload: IMealAttendance) => {
  const { student, date, academicYear } = payload;

  // Calculate month from date
  const month = moment(date).format('YYYY-MM');

  const existingAttendance = await MealAttendance.findOne({
    student,
    date,
    academicYear,
  });

  if (existingAttendance) {
    const result = await MealAttendance.findByIdAndUpdate(
      existingAttendance._id,
      { ...payload, month },
      { new: true, runValidators: true }
    );
    return result;
  }

  const result = await MealAttendance.create({ ...payload, month });
  return result;
};

const bulkCreateAttendance = async (payload: { attendances: IBulkMealAttendance[], academicYear: string }) => {
  const { attendances, academicYear } = payload;
  const operations = [];

  for (const att of attendances) {
    const month = moment(att.date).format('YYYY-MM');
    const totalMeals = [att.breakfast, att.lunch, att.dinner].filter(Boolean).length;
    const mealCost = totalMeals * 55;

    operations.push({
      updateOne: {
        filter: {
          student: att.studentId,
          date: att.date,
          academicYear
        },
        update: {
          student: att.studentId,
          date: att.date,
          month,
          academicYear,
          breakfast: att.breakfast,
          lunch: att.lunch,
          dinner: att.dinner,
          totalMeals,
          mealCost,
          mealRate: 55,
        },
        upsert: true,
      },
    });
  }

  const result = await MealAttendance.bulkWrite(operations);
  return result;
};

const getAttendanceByStudentAndMonth = async (studentId: string, month: string, academicYear: string) => {
  const result = await MealAttendance.find({
    student: studentId,
    month,
    academicYear,
  }).sort({ date: 1 });

  return result;
};

const getMonthlyAttendanceSheet = async (classId: string, month: string, academicYear: string) => {
  // Get all students of the class
  const students = await Student.find({
    class: classId,
    activeSession: academicYear,
    admissionStatus: 'enrolled',
  }).select('studentId name nameBangla studentClassRoll category');

  // Get all attendance records for the month
  const attendances = await MealAttendance.find({
    month,
    academicYear,
  });

  // Create a map for quick lookup
  const attendanceMap = new Map();
  attendances.forEach(att => {
    const key = `${att.student.toString()}_${moment(att.date).format('YYYY-MM-DD')}`;
    attendanceMap.set(key, att);
  });

  // Get all dates of the month
  const startDate = moment(`${month}-01`);
  const endDate = startDate.clone().endOf('month');
  const dates = [];
  let currentDate = startDate.clone();
  while (currentDate <= endDate) {
    dates.push(currentDate.format('YYYY-MM-DD'));
    currentDate.add(1, 'day');
  }

  // Prepare sheet data
  const sheetData = students.map(student => {
    const studentAttendance = dates.map(date => {
      const key = `${student._id.toString()}_${date}`;
      const attendance = attendanceMap.get(key);
      return {
        date,
        breakfast: attendance?.breakfast || false,
        lunch: attendance?.lunch || false,
        dinner: attendance?.dinner || false,
        totalMeals: attendance?.totalMeals || 0,
      };
    });

    const totalMeals = studentAttendance.reduce((sum, day) => sum + day.totalMeals, 0);
    const mealCost = totalMeals * 55;

    return {
      student: {
        id: student._id,
        name: student.name,
        nameBangla: student.nameBangla,
        roll: student.studentClassRoll,
        category: student.category,
      },
      attendance: studentAttendance,
      totalMeals,
      mealCost,
    };
  });

  return {
    month,
    academicYear,
    dates,
    students: sheetData,
  };
};

const getMonthlySummary = async (classId: string, month: string, academicYear: string) => {
  const sheetData = await getMonthlyAttendanceSheet(classId, month, academicYear);

  const summary = sheetData.students.map(student => {
    const monthlyMealFee = student.student.category === 'Residential' ? 5000 : 0;
    const adjustment = monthlyMealFee - student.mealCost;

    return {
      studentName: student.student.name,
      studentRoll: student.student.roll,
      totalMeals: student.totalMeals,
      actualMealCost: student.mealCost,
      monthlyMealFee,
      adjustment: adjustment > 0 ? `+${adjustment}` : adjustment,
      netPayable: student.mealCost,
    };
  });

  return {
    month,
    academicYear,
    summary,
    totalStudents: summary.length,
    totalMeals: summary.reduce((sum, s) => sum + s.totalMeals, 0),
    totalMealCost: summary.reduce((sum, s) => sum + s.actualMealCost, 0),
  };
};

const deleteAttendance = async (id: string) => {
  const result = await MealAttendance.findByIdAndDelete(id);
  if (!result) {
    throw new AppError(httpStatus.NOT_FOUND, 'Meal attendance not found');
  }
  return result;
};

export const mealAttendanceServices = {
  createOrUpdateAttendance,
  bulkCreateAttendance,
  getAttendanceByStudentAndMonth,
  getMonthlyAttendanceSheet,
  getMonthlySummary,
  deleteAttendance,
};