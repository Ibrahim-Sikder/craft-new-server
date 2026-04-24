import { z } from 'zod';

const createAttendanceValidation = z.object({
  body: z.object({
    student: z.string(),
    date: z.string(),
    academicYear: z.string(),
    breakfast: z.boolean().optional(),
    lunch: z.boolean().optional(),
    dinner: z.boolean().optional(),
    isHoliday: z.boolean().optional(),
    isAbsent: z.boolean().optional(),
    remarks: z.string().optional(),
  }),
});

const bulkAttendanceValidation = z.object({
  body: z.object({
    attendances: z.array(z.object({
      studentId: z.string(),
      date: z.string(),
      breakfast: z.boolean().optional(),
      lunch: z.boolean().optional(),
      dinner: z.boolean().optional(),
    })),
    academicYear: z.string(),
  }),
});

export { createAttendanceValidation, bulkAttendanceValidation };