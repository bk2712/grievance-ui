import { z } from 'zod';

/**
 * Zod schemas for form validation. Mirror backend validation rules.
 */

export const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});
export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    firstname: z.string().min(2, 'First name must be at least 2 characters'),
    lastname: z.string().min(1, 'Last name is required'),
    email: z.string().email('Please enter a valid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Must contain an uppercase letter')
      .regex(/[a-z]/, 'Must contain a lowercase letter')
      .regex(/[0-9]/, 'Must contain a digit'),
    confirmPassword: z.string(),
    phone: z
      .string()
      .regex(/^[0-9+\-\s()]{7,20}$/, 'Please enter a valid phone number')
      .optional()
      .or(z.literal('')),
    city: z.string().optional().or(z.literal('')),
    state: z.string().optional().or(z.literal('')),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });
export type RegisterFormValues = z.infer<typeof registerSchema>;

export const verifyOtpSchema = z.object({
  email: z.string().email(),
  otp: z.string().length(6, 'OTP must be 6 digits').regex(/^\d{6}$/, 'OTP must be numeric'),
});
export type VerifyOtpFormValues = z.infer<typeof verifyOtpSchema>;

export const resetPasswordSchema = z
  .object({
    email: z.string().email(),
    otp: z.string().length(6, 'OTP must be 6 digits'),
    newPassword: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });
export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

export const grievanceSubmitSchema = z.object({
  title: z
    .string()
    .min(10, 'Title must be at least 10 characters')
    .max(200, 'Title must be 200 characters or fewer'),
  description: z
    .string()
    .min(30, 'Please describe the issue in at least 30 characters')
    .max(5000, 'Description must be 5000 characters or fewer'),
  departmentId: z.string().optional().or(z.literal('')),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
});
export type GrievanceSubmitFormValues = z.infer<typeof grievanceSubmitSchema>;

export const grievanceRemarkSchema = z.object({
  message: z.string().min(1, 'Remark cannot be empty').max(2000),
  internal: z.boolean().optional(),
});
export type GrievanceRemarkFormValues = z.infer<typeof grievanceRemarkSchema>;

export const grievanceStatusUpdateSchema = z.object({
  status: z.enum([
    'DRAFT',
    'PAYMENT_PENDING',
    'SUBMITTED',
    'UNDER_REVIEW',
    'ASSIGNED',
    'IN_PROGRESS',
    'RESOLVED',
    'REJECTED',
    'REOPENED',
    'ESCALATED',
    'CLOSED',
  ]),
  note: z.string().max(2000).optional(),
  assignedOfficerId: z.string().optional(),
});
export type GrievanceStatusUpdateFormValues = z.infer<typeof grievanceStatusUpdateSchema>;
