
import { z } from 'zod';

const passwordSchema = z
  .string()
  .min(12, 'Password must contain at least 12 characters')
  .refine(
    (value) => Buffer.byteLength(value, 'utf8') <= 72,
    'Password exceeds bcrypt byte limit'
  );

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email()
    .max(254),

  password: z
    .string()
    .min(1)
    .refine(
      (value) => Buffer.byteLength(value, 'utf8') <= 72,
      'Invalid password'
    ),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1)
      .refine(
        (value) => Buffer.byteLength(value, 'utf8') <= 72
      ),

    newPassword: passwordSchema,

    confirmPassword: passwordSchema,
  })
  .refine(
    (data) => data.newPassword === data.confirmPassword,
    {
      message: 'Passwords do not match',
      path: ['confirmPassword'],
    }
  )
  .refine(
    (data) => data.currentPassword !== data.newPassword,
    {
      message: 'New password must be different',
      path: ['newPassword'],
    }
  );

export type LoginInput = z.infer<typeof loginSchema>;

export type ChangePasswordInput =
  z.infer<typeof changePasswordSchema>;
