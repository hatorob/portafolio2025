import { loginSchema } from '@portafolio/shared';
import { z } from 'zod';
import { hashPassword } from '../auth/passwords.js';
import type { PrismaClient } from '../generated/prisma/client.js';

// Solo lo que usa el seed, para poder probarlo con un cliente falso.
type Db = { user: Pick<PrismaClient['user'], 'findFirst' | 'create'> };

const seedSchema = z.object({
  email: loginSchema.shape.email,
  // Más estricta que el login: es la contraseña de la única cuenta del panel.
  password: z.string().min(12, 'debe tener al menos 12 caracteres').max(200),
});

export type SeedResult = { status: 'created'; email: string } | { status: 'exists'; email: string; sameEmail: boolean };

/**
 * Crea el único usuario ADMIN. Se puede ejecutar varias veces: si ya existe un ADMIN no cambia nada
 * (ni su contraseña), así que volver a correr el seed nunca pisa una contraseña cambiada a mano.
 */
export async function ensureAdmin(db: Db, input: { email: string | undefined; password: string | undefined }): Promise<SeedResult> {
  const parsed = seedSchema.safeParse(input);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`SEED_OWNER_EMAIL / SEED_OWNER_PASSWORD inválidos → ${problems}`);
  }
  const { email, password } = parsed.data;

  const existing = await db.user.findFirst({ where: { role: 'ADMIN' }, select: { email: true } });
  if (existing) return { status: 'exists', email: existing.email, sameEmail: existing.email === email };

  await db.user.create({ data: { email, passwordHash: await hashPassword(password), role: 'ADMIN' } });
  return { status: 'created', email };
}
