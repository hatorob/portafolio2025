import { describe, expect, it } from 'vitest';
import { IS_PUBLIC, ROLES } from '../auth/decorators.js';
import { FilesController } from './files.controller.js';

// Subir y borrar exigen ADMIN; solo la lectura es pública. Un método nuevo sin decorador queda protegido por el guard global, pero aquí se ve.
describe('FilesController: autorización', () => {
  const handler = (name: string) => (FilesController.prototype as unknown as Record<string, object>)[name] as object;

  it.each(['upload', 'remove'])('%s exige ADMIN y no es público', (name) => {
    expect(Reflect.getMetadata(ROLES, handler(name))).toEqual(['ADMIN']);
    expect(Reflect.getMetadata(IS_PUBLIC, handler(name))).toBeUndefined();
  });

  it('read es público', () => {
    expect(Reflect.getMetadata(IS_PUBLIC, handler('read'))).toBe(true);
  });
});
