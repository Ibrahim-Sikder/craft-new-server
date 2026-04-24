import express from 'express';
import { mealAttendanceControllers } from './controller';
import { validateRequest } from '../../middlewares/validateRequest';
import { bulkAttendanceValidation, createAttendanceValidation } from './validation';

const router = express.Router();

router.post(
  '/',
  validateRequest(createAttendanceValidation),
  mealAttendanceControllers.createOrUpdateAttendance
);

router.post(
  '/bulk',
  validateRequest(bulkAttendanceValidation),
  mealAttendanceControllers.bulkCreateAttendance
);

router.get(
  '/student',
  mealAttendanceControllers.getAttendanceByStudentAndMonth
);

router.get(
  '/sheet',
  mealAttendanceControllers.getMonthlyAttendanceSheet
);

router.get(
  '/summary',
  mealAttendanceControllers.getMonthlySummary
);

router.delete(
  '/:id',
  mealAttendanceControllers.deleteAttendance
);

export const mealAttendanceRoutes = router;