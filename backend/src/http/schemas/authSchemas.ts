import { z } from 'zod';

export const PASSWORD_MIN_LENGTH = 8;

export const registerSchema = z.object({
  name: z
    .string({ error: 'Name is required' })
    .trim()
    .min(1, { error: 'Name is required' })
    .max(100, { error: 'Name must be at most 100 characters' }),
  email: z
    .string({ error: 'Email is required' })
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: 'Email must be a valid email address' })),
  password: z
    .string({ error: 'Password is required' })
    .min(PASSWORD_MIN_LENGTH, {
      error: `Password must be at least ${PASSWORD_MIN_LENGTH} characters`,
    })
    .max(128, { error: 'Password must be at most 128 characters' }),
});

export const loginSchema = z.object({
  email: z.string({ error: 'Email is required' }).trim().min(1, { error: 'Email is required' }),
  password: z.string({ error: 'Password is required' }).min(1, { error: 'Password is required' }),
});
