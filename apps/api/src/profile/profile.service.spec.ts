import { describe, expect, it } from 'vitest';
import { Prisma } from '../generated/prisma/client.js';
import { toData } from './profile.service.js';

describe('toData (perfil)', () => {
  it('mediaSocial null se guarda como DbNull (Prisma no acepta un null suelto en columnas JSON)', () => {
    expect(toData({ mediaSocial: null }).mediaSocial).toBe(Prisma.DbNull);
  });

  it('mediaSocial con datos pasa tal cual, y sin enviarlo no se toca', () => {
    expect(toData({ mediaSocial: { github: 'https://github.com/x' } }).mediaSocial).toEqual({ github: 'https://github.com/x' });
    expect('mediaSocial' in toData({ role: 'Dev' })).toBe(false);
  });
});
