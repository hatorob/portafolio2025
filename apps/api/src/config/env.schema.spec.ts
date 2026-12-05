import { describe, expect, it } from 'vitest';
import { validateEnv } from './env.schema.js';

const base = {
  DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
  WEB_ORIGIN: 'http://localhost:5173',
  JWT_SECRET: 'x'.repeat(32),
};

describe('validateEnv', () => {
  it('acepta lo mínimo y aplica los valores por defecto', () => {
    expect(validateEnv(base)).toMatchObject({ NODE_ENV: 'development', PORT: 3000, LOG_LEVEL: 'info', STORAGE_DIR: './storage' });
  });

  it('convierte PORT a número', () => {
    expect(validateEnv({ ...base, PORT: '4000' }).PORT).toBe(4000);
  });

  it.each(['DATABASE_URL', 'WEB_ORIGIN', 'JWT_SECRET'])('falla si falta %s', (key) => {
    const { [key]: _omitida, ...resto } = base as Record<string, string>;
    expect(() => validateEnv(resto)).toThrow(key);
  });

  it('rechaza un JWT_SECRET corto', () => {
    expect(() => validateEnv({ ...base, JWT_SECRET: 'corto' })).toThrow('al menos 32 bytes');
  });

  it('rechaza un WEB_ORIGIN con "/" final o con ruta', () => {
    expect(() => validateEnv({ ...base, WEB_ORIGIN: 'http://localhost:5173/' })).toThrow('solo el origen');
    expect(() => validateEnv({ ...base, WEB_ORIGIN: 'http://localhost:5173/app' })).toThrow('solo el origen');
  });

  it('rechaza una DATABASE_URL que no sea de PostgreSQL', () => {
    expect(() => validateEnv({ ...base, DATABASE_URL: 'mysql://u:p@localhost/db' })).toThrow('DATABASE_URL');
  });
});
