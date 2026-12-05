import { execFileSync } from 'node:child_process';
import { rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import pg from 'pg';
import { E2E_STORAGE_DIR } from './setup-env.js';

/**
 * Deja una base vacía con todas las migraciones aplicadas (el mismo `prisma migrate deploy` que usará el despliegue,
 * así que también valida el SQL de la migración inicial).
 * Borra y recrea la base en cada ejecución; por eso solo acepta nombres que terminen en _e2e: apuntarlo
 * por error a la base real sería catastrófico.
 */
export default async function setup(): Promise<() => Promise<void>> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('Falta DATABASE_URL. Ejemplo: postgresql://postgres:postgres@localhost:5432/portafolio_e2e');

  const name = decodeURIComponent(new URL(url).pathname.slice(1));
  if (!/^[a-z0-9_]+_e2e$/.test(name)) {
    throw new Error(`Las pruebas e2e borran la base de datos: el nombre debe terminar en _e2e (recibido: "${name}")`);
  }

  const maintenance = new URL(url);
  maintenance.pathname = '/postgres';
  const client = new pg.Client({ connectionString: maintenance.toString() });
  await client.connect();
  try {
    await client.query(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
    await client.query(`CREATE DATABASE "${name}"`);
  } finally {
    await client.end();
  }

  execFileSync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], { stdio: 'inherit', env: process.env, shell: process.platform === 'win32' });

  return () => rm(resolve(E2E_STORAGE_DIR), { recursive: true, force: true });
}
