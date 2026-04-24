/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */

import { Student } from "./student.model";

/**
 * Generate Student ID in format: CII0001, CII0002, etc.
 * @param className - Optional class name for future extension
 * @returns Promise<string> - Generated student ID
 */
export const generateStudentId = async (className?: string): Promise<string> => {
  const prefix = 'CII';

  // Pattern to find the last student ID with CII prefix followed by 4 digits
  const pattern = `^${prefix}\\d{4}$`;

  // Find the last student ID with matching pattern
  const lastStudent = await Student.findOne(
    {
      studentId: { $regex: pattern, $options: 'i' },
    },
    { studentId: 1 },
  )
    .sort({ studentId: -1 })
    .lean();

  let sequenceNumber = 1;

  if (lastStudent?.studentId) {
    // Extract the numeric part after prefix
    const numericPart = lastStudent.studentId.slice(prefix.length);
    sequenceNumber = parseInt(numericPart, 10) + 1;

    // Check for maximum limit
    if (sequenceNumber > 9999) {
      throw new Error('Student ID sequence exceeded maximum (CII9999)');
    }
  }

  // Generate ID with 4-digit padding
  const studentId = `${prefix}${sequenceNumber.toString().padStart(4, '0')}`;

  return studentId;
};

/**
 * Generate multiple student IDs at once
 * @param count - Number of IDs to generate
 * @returns Promise<string[]> - Array of generated student IDs
 */
export const generateMultipleStudentIds = async (count: number): Promise<string[]> => {
  const ids: string[] = [];

  for (let i = 0; i < count; i++) {
    const id = await generateStudentId();
    ids.push(id);
  }

  return ids;
};

/**
 * Validate student ID format
 * @param studentId - Student ID to validate
 * @returns boolean - True if valid format
 */
export const isValidStudentId = (studentId: string): boolean => {
  const pattern = /^CII\d{4}$/;
  return pattern.test(studentId);
};

/**
 * Extract sequence number from student ID
 * @param studentId - Student ID (e.g., CII0001)
 * @returns number - Sequence number (e.g., 1)
 */
export const extractSequenceFromStudentId = (studentId: string): number => {
  const prefix = 'CII';
  if (!studentId.startsWith(prefix)) {
    throw new Error('Invalid student ID format');
  }
  const numericPart = studentId.slice(prefix.length);
  return parseInt(numericPart, 10);
};