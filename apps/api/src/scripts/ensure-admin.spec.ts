import { describe, expect, it, vi } from 'vitest';
import { verifyPassword } from '../auth/passwords.js';
import { ensureAdmin } from './ensure-admin.js';

const dbWith = (existing: { email: string } | null) => ({
  user: { findFirst: vi.fn().mockResolvedValue(existing), create: vi.fn().mockResolvedValue({}) },
});
const valid = { email: ' Admin@Example.com ', password: 'una-contraseña-segura' };

describe('ensureAdmin', () => {
  it('crea el ADMIN con el correo normalizado y la contraseña con hash', async () => {
    const db = dbWith(null);
    expect(await ensureAdmin(db as never, valid)).toEqual({ status: 'created', email: 'admin@example.com' });
    const data = db.user.create.mock.calls[0][0].data;
    expect(data).toMatchObject({ email: 'admin@example.com', role: 'ADMIN' });
    expect(data.passwordHash).not.toContain('una-contraseña-segura');
    expect(await verifyPassword(data.passwordHash, 'una-contraseña-segura')).toBe(true);
  });

  it('si ya hay un ADMIN no crea nada ni toca su contraseña', async () => {
    const db = dbWith({ email: 'admin@example.com' });
    expect(await ensureAdmin(db as never, valid)).toEqual({ status: 'exists', email: 'admin@example.com', sameEmail: true });
    expect(db.user.create).not.toHaveBeenCalled();
  });

  it('avisa si el correo del entorno es distinto del ADMIN existente', async () => {
    const db = dbWith({ email: 'otro@example.com' });
    expect(await ensureAdmin(db as never, valid)).toMatchObject({ status: 'exists', sameEmail: false });
  });

  it.each([
    [{ email: undefined, password: valid.password }, 'email'],
    [{ email: valid.email, password: undefined }, 'password'],
    [{ email: valid.email, password: 'corta' }, 'al menos 12'],
    [{ email: 'no-es-un-correo', password: valid.password }, 'email'],
  ])('rechaza entradas inválidas (%#) sin tocar la base', async (input, mensaje) => {
    const db = dbWith(null);
    await expect(ensureAdmin(db as never, input)).rejects.toThrow(mensaje);
    expect(db.user.findFirst).not.toHaveBeenCalled();
    expect(db.user.create).not.toHaveBeenCalled();
  });
});
