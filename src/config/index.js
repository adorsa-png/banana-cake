import { z } from 'zod';

// Load .env if present. Existing process.env values take precedence.
try {
  process.loadEnvFile();
} catch {
  // no .env file — rely on process.env / defaults
}

const rawEnv = {
  PORT: process.env.PORT ?? '3000',
  DB_PATH: process.env.DB_PATH ?? './data/dev.db',
  CORS_ORIGINS: process.env.CORS_ORIGINS ?? 'http://localhost:5173',
  SEEK_RATE_MS: process.env.SEEK_RATE_MS ?? '1',
};

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535),
  DB_PATH: z.string().trim().min(1),
  CORS_ORIGINS: z
    .string()
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    )
    .pipe(z.array(z.string().url()).min(1, 'CORS_ORIGINS must contain at least one origin')),
  SEEK_RATE_MS: z.coerce.number().positive(),
});

const parsed = envSchema.safeParse(rawEnv);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
    .join('\n');
  throw new Error(`Invalid environment configuration:\n${details}`);
}

export const config = Object.freeze({
  port: parsed.data.PORT,
  dbPath: parsed.data.DB_PATH,
  corsOrigins: Object.freeze(parsed.data.CORS_ORIGINS),
  seekRateMsPerCylinder: parsed.data.SEEK_RATE_MS,
});
