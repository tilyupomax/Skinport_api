import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().max(65535).default(3000),
  DATABASE_URL: z
    .string()
    .default('postgres://postgres:postgres@localhost:5432/dataluna'),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  SKINPORT_API_URL: z.string().url().default('https://skinport.com/api/v2/items'),
  SKINPORT_APP_ID: z.string().default('730'),
  SKINPORT_CURRENCY: z.string().default('EUR'),
  SKINPORT_CACHE_SECONDS: z.coerce.number().int().positive().default(300),
  CORS_ORIGINS: z.string().default('*'),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),
  RATE_LIMIT_TIME_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
  RATE_LIMIT_ALLOW_LIST: z.string().default(''),
  HEALTHCHECK_ROUTE: z.string().default('/health'),
  HEALTHCHECK_MAX_EVENT_LOOP_DELAY_MS: z.coerce.number().int().positive().default(1_000),
  HEALTHCHECK_MAX_HEAP_USED_BYTES: z.coerce.number().int().positive().default(150_000_000),
  HEALTHCHECK_MAX_RSS_BYTES: z.coerce.number().int().positive().default(250_000_000)
});

export type Env = z.infer<typeof envSchema>;

export const env = envSchema.parse(process.env);

export const isProduction = env.NODE_ENV === 'production';

export default env;
