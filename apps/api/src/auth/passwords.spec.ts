import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from './passwords.js';

describe('passwords', () => {
  it('verifica la contraseña correcta y rechaza la incorrecta', async () => {
    const hash = await hashPassword('una-contraseña-larga');
    expect(hash).not.toContain('una-contraseña-larga');
    expect(await verifyPassword(hash, 'una-contraseña-larga')).toBe(true);
    expect(await verifyPassword(hash, 'otra')).toBe(false);
  });

  it('rechaza cuando el usuario no existe (sin hash) y nunca lanza', async () => {
    expect(await verifyPassword(undefined, 'lo-que-sea')).toBe(false);
    expect(await verifyPassword('esto-no-es-un-hash', 'x')).toBe(false);
  });
});
