import { target, integrationRequested, requireTarget, assertApplicationTarget } from './test-target.cjs';
import dotenv from 'dotenv';
import { z } from 'zod';

const testing = integrationRequested(process.env);
if (!testing) dotenv.config();
const offline = process.env.VITEST && process.env.LSG_OFFLINE === '1';
if (testing && !offline) requireTarget(process.env, 'runner');

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

  FIREBASE_STORAGE_BUCKET: z.string().regex(/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/).optional(),
  TRUST_PROXY_HOPS: z.enum(['0','1']).default('0'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),

  APP_NAME: z.string().default('LOS SANTOS GARAGE'),

  API_PREFIX: z.string().default('/api/v1'),

  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

  DB_HOST: z.string().min(1),

  DB_PORT: z.coerce.number().int().positive().default(5432),

  DB_NAME: z.string().min(1),

  DB_TEST_NAME: z.string().default(target.database),

  DB_USER: z.string().min(1),

  DB_PASSWORD: z.string().min(1),

  DB_SSL: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),

  JWT_SECRET: z.string().min(64),

  JWT_EXPIRES_IN: z.coerce
    .number()
    .int()
    .positive()
    .default(900),

  BCRYPT_ROUNDS: z.coerce.number().int().min(10).max(15).default(12),

  CORS_ORIGINS: z
    .string()
    .default('http://localhost:4200,http://localhost:4201')
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean)
    ),

  BUSINESS_NAME: z.string().default('Los Santos Garage'),

  BUSINESS_CURRENCY: z.string().length(3).default('PEN'),

  BUSINESS_TIMEZONE: z.string().default('America/Lima'),

  BUSINESS_WHATSAPP: z
    .string()
    .regex(/^(\d{8,15})?$/)
    .default(''),
  REFRESH_TOKEN_EXPIRES_DAYS: z.coerce
    .number()
    .int()
    .min(1)
    .max(30)
    .default(7),

  JWT_ISSUER: z.string().default('lsg-backend'),

  JWT_AUDIENCE: z.string().default('lsg-admin'),

  AUTH_COOKIE_NAME: z.string().default('lsg_refresh_token'),

  AUTH_COOKIE_SECURE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),

  AUTH_COOKIE_SAME_SITE: z
    .enum(['strict', 'lax', 'none'])
    .default('lax'),
}).refine(
  value => value.AUTH_COOKIE_SECURE ||
    (value.NODE_ENV !== 'production' && value.AUTH_COOKIE_SAME_SITE !== 'none'),
  { path: ['AUTH_COOKIE_SECURE'], message: 'Secure cookies required in production or with SameSite=None' }
);

const result = envSchema.safeParse(testing && !offline
  ? { ...process.env, DB_PASSWORD: process.env.LSG_IT_PASSWORD }
  : process.env);
if (!testing) assertApplicationTarget(process.env);

if (!result.success) {
  console.error('Invalid environment variables:', result.error.flatten().fieldErrors);

  process.exit(1);
}

export const env = result.data;
