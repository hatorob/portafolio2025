import { z } from 'zod';

const atLeast32Bytes = (s: string) => Buffer.byteLength(s) >= 32;

// Variables de entorno de la API. Si falta o es inválida una obligatoria, la API no arranca.
// Las del seed (SEED_OWNER_*) no están aquí: solo las lee el script de seed.
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  // CORS compara el origen tal cual: una "/" final o una ruta lo harían fallar sin avisar.
  WEB_ORIGIN: z.url().refine((s) => new URL(s).origin === s, 'debe ser solo el origen, sin ruta ni "/" final'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  // Firma de los access tokens (HS256).
  JWT_SECRET: z.string().refine(atLeast32Bytes, 'debe tener al menos 32 bytes'),
  STORAGE_DIR: z.string().min(1).default('./storage'),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): Env {
  const result = envSchema.safeParse(config);
  if (!result.success) {
    const problems = result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Variables de entorno inválidas → ${problems}`);
  }
  return result.data;
}
