import { z } from 'zod';

/** Normalize Indian phone numbers to +91XXXXXXXXXX format. */
export function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/[\s\-()]/g, '');
  if (digits.startsWith('+')) return digits;
  if (digits.startsWith('91') && digits.length === 12) return `+${digits}`;
  return `+91${digits}`;
}

export const indianPhoneSchema = z
  .string()
  .transform((val: string) => normalizeIndianPhone(val))
  .refine((val: string) => /^\+91[6-9]\d{9}$/.test(val), {
    message: 'Enter a valid 10-digit Indian mobile number',
  });

export const strongPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must not exceed 128 characters')
  .refine((val: string) => /[A-Z]/.test(val), {
    message: 'Password must contain at least one uppercase letter',
  })
  .refine((val: string) => /[a-z]/.test(val), {
    message: 'Password must contain at least one lowercase letter',
  })
  .refine((val: string) => /\d/.test(val), {
    message: 'Password must contain at least one digit',
  });

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Name must be at least 2 characters').max(255),
    email: z.string().trim().email('Enter a valid email address'),
    phone: indianPhoneSchema,
    password: strongPasswordSchema,
    confirmPassword: z.string(),
  })
  .refine((data: { password: string; confirmPassword: string }) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const otpVerifySchema = z.object({
  otp: z
    .string()
    .regex(/^\d{6}$/, 'OTP must be a 6-digit numeric code'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type OTPVerifyInput = z.infer<typeof otpVerifySchema>;
