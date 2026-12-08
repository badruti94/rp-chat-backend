import z from 'zod/v3';

export const registerSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(8).max(200).regex(/[0-9]/, 'must contain number'),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(200),
});

export const verifyRegisterSchema = z.object({
  email: z.string().email(),
  otp: z.string().min(6).max(6),
});

export const refreshSchema = z.object({
  refreshToken: z.string(),
});

export const forgetPasswordSchema = z.object({
  email: z.string().email(),
});

export const resetPasswordSchema = z.object({
  email: z.string().email(),
  otp: z.string().min(6).max(6),
  new_password: z
    .string()
    .min(8)
    .max(200)
    .regex(/[0-9]/, 'must contain number'),
});
