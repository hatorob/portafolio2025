// Datos iniciales: solo el usuario ADMIN (SEED_OWNER_EMAIL / SEED_OWNER_PASSWORD). Nada de contenido de ejemplo:
// el contenido real se carga desde el panel. Se puede ejecutar varias veces.
import { createPrismaClient } from '../prisma/create-prisma-client.js';
import { ensureAdmin } from './ensure-admin.js';

const { DATABASE_URL, SEED_OWNER_EMAIL, SEED_OWNER_PASSWORD } = process.env;
if (!DATABASE_URL) throw new Error('Falta DATABASE_URL');

const prisma = createPrismaClient(DATABASE_URL);
try {
  const result = await ensureAdmin(prisma, { email: SEED_OWNER_EMAIL, password: SEED_OWNER_PASSWORD });
  if (result.status === 'created') {
    console.log(`Seed listo: administrador ${result.email} creado.`);
  } else {
    console.log(`Seed: ya existe un administrador (${result.email}); no se cambió nada.`);
    if (!result.sameEmail) console.warn('Aviso: SEED_OWNER_EMAIL es distinto del administrador existente y se ignoró.');
  }
} finally {
  await prisma.$disconnect();
}
