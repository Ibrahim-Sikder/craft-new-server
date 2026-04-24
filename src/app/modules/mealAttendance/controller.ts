import httpStatus from 'http-status';
import sendResponse from '../../../utils/sendResponse';
import { catchAsync } from '../../../utils/catchAsync';
import { mealAttendanceServices } from './service';

const createOrUpdateAttendance = catchAsync(async (req, res) => {
  const result = await mealAttendanceServices.createOrUpdateAttendance(req.body);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Meal attendance saved successfully',
    data: result,
  });
});

const bulkCreateAttendance = catchAsync(async (req, res) => {
  const result = await mealAttendanceServices.bulkCreateAttendance(req.body);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Bulk meal attendance saved successfully',
    data: result,
  });
});

const getAttendanceByStudentAndMonth = catchAsync(async (req, res) => {
  const { studentId, month, academicYear } = req.query;
  const result = await mealAttendanceServices.getAttendanceByStudentAndMonth(
    studentId as string,
    month as string,
    academicYear as string
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Meal attendance retrieved successfully',
    data: result,
  });
});

const getMonthlyAttendanceSheet = catchAsync(async (req, res) => {
  const { classId, month, academicYear } = req.query;
  const result = await mealAttendanceServices.getMonthlyAttendanceSheet(
    classId as string,
    month as string,
    academicYear as string
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Monthly attendance sheet retrieved successfully',
    data: result,
  });
});

const getMonthlySummary = catchAsync(async (req, res) => {
  const { classId, month, academicYear } = req.query;
  const result = await mealAttendanceServices.getMonthlySummary(
    classId as string,
    month as string,
    academicYear as string
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Monthly summary retrieved successfully',
    data: result,
  });
});

const deleteAttendance = catchAsync(async (req, res) => {
  const result = await mealAttendanceServices.deleteAttendance(req.params.id);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Meal attendance deleted successfully',
    data: result,
  });
});

export const mealAttendanceControllers = {
  createOrUpdateAttendance,
  bulkCreateAttendance,
  getAttendanceByStudentAndMonth,
  getMonthlyAttendanceSheet,
  getMonthlySummary,
  deleteAttendance,
};