import { z } from 'zod';

const email = z
  .string({ error: 'Email is required' })
  .trim()
  .toLowerCase()
  .email('Enter a valid email address');

export const signupSchema = z.object({
  name: z.string().trim().max(60, 'Name is too long').optional(),
  email,
  // bcrypt only uses the first 72 bytes, so cap it there.
  password: z
    .string({ error: 'Password is required' })
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password must be at most 72 characters'),
});

export const loginSchema = z.object({
  email,
  password: z.string({ error: 'Password is required' }).min(1, 'Password is required'),
});

export const sendMessageSchema = z.object({
  message: z
    .string({ error: 'Message is required' })
    .trim()
    .min(1, 'Message cannot be empty')
    .max(2000, 'Message is too long (max 2000 characters)'),
  conversationId: z
    .string()
    .regex(/^[a-f\d]{24}$/i, 'Invalid conversation id')
    .optional()
    .nullable(),
});
