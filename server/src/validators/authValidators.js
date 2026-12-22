import { z } from 'zod';


const email = z
  .string({ required_error: 'Email is required' })
  .trim()
  .toLowerCase()
  .max(254, 'Email is too long')
  .email('Enter a valid email address');

export const registerSchema = z.object({
  name: z
    .string({ required_error: 'Name is required' })
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(80, 'Name is too long'),

  email,

  password: z
    .string({ required_error: 'Password is required' })
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password must be at most 72 characters')
    .regex(/[A-Za-z]/, 'Password must contain a letter')
    .regex(/\d/, 'Password must contain a number'),

  sessionToken: z
    .string()
    .regex(/^[a-f0-9]{64}$/, 'Invalid verification session'),
});



export const loginSchema = z.object({
  email,
  password: z.string({ required_error: 'Password is required' }).min(1, 'Password is required').max(72),
});


export const sendOtpSchema = z.object({
  email,
});


export const verifyOtpSchema = z.object({
  sessionToken: z.string().regex(
    /^[a-f0-9]{64}$/,
    'Invalid verification session',
  ),
  otp: z.string().regex(
    /^\d{6}$/,
    'OTP must contain exactly 6 digits',
  ),
});



export const resendOtpSchema = z.object({
  sessionToken: z.string().regex(
    /^[a-f0-9]{64}$/,
    'Invalid verification session',
  ),
});
