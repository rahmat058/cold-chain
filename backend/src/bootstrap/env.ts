import dotenv from 'dotenv'
import { z } from 'zod'

dotenv.config({ path: process.env.NODE_ENV === 'test' ? '.env.test' : '.env' })

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z
    .string()
    .min(1)
    .refine((v) => v.startsWith('postgresql://') || v.startsWith('postgres://'), {
      message: 'DATABASE_URL must start with postgresql:// or postgres://',
    })
    .default('postgresql://coldchain:coldchain@localhost:5432/coldchain?schema=public'),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'http', 'debug']).default('info'),
  REDIS_URL: z
    .string()
    .min(1)
    .refine((v) => v.startsWith('redis://') || v.startsWith('rediss://'), {
      message: 'REDIS_URL must start with redis:// or rediss://',
    })
    .default('redis://localhost:6379'),
  REDIS_CACHE_TTL_SECONDS: z.coerce.number().int().positive().max(3600).default(60),
  MAIL_ENABLED: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
  SMTP_HOST: z.string().trim().min(1).default('localhost'),
  SMTP_PORT: z.coerce.number().int().positive().max(65535).default(1025),
  MAIL_FROM: z.string().trim().email().default('no-reply@coldchain.local'),
  BOOKING_CONFIRMATION_TO: z.string().trim().email().default('ops@coldchain.local'),
  RESCUE_DISPATCH_TO: z.string().trim().email().default('ops@coldchain.local'),
})

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors)
  process.exit(1)
}

export const env = {
  nodeEnv: parsed.data.NODE_ENV,
  port: parsed.data.PORT,
  databaseUrl: parsed.data.DATABASE_URL,
  corsOrigins: parsed.data.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  logLevel: parsed.data.LOG_LEVEL,
  redisUrl: parsed.data.REDIS_URL,
  redisCacheTtlSeconds: parsed.data.REDIS_CACHE_TTL_SECONDS,
  mailEnabled: parsed.data.MAIL_ENABLED,
  smtpHost: parsed.data.SMTP_HOST,
  smtpPort: parsed.data.SMTP_PORT,
  mailFrom: parsed.data.MAIL_FROM,
  bookingConfirmationTo: parsed.data.BOOKING_CONFIRMATION_TO,
  rescueDispatchTo: parsed.data.RESCUE_DISPATCH_TO,
  isProd: parsed.data.NODE_ENV === 'production',
}
