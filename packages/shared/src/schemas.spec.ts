import { describe, expect, it } from 'vitest';
import {
  MAX_LIMIT,
  createExperienceSchema,
  createProjectSchema,
  loginSchema,
  projectListOptionsSchema,
  storageKeySchema,
  updateProjectSchema,
  updateProfileSchema,
} from './index.js';

const UUID = '3f2b8c1e-9a4d-4e6b-8f1a-2c7d5e9b0a13';

describe('crear', () => {
  it('aplica los valores por defecto', () => {
    const p = createProjectSchema.parse({ title: 'Mi app', slug: 'mi-app', shortDescription: 'Resumen' });
    expect(p).toMatchObject({ skills: [], featured: false, published: false, priority: 0 });
  });

  it('rechaza un slug con mayúsculas o espacios', () => {
    expect(createProjectSchema.safeParse({ title: 'x', slug: 'Mi App', shortDescription: 'y' }).success).toBe(false);
  });

  it('rechaza una experiencia que termina antes de empezar', () => {
    const r = createExperienceSchema.safeParse({ company: 'A', role: 'B', dateInit: '2024-05-01', dateEnd: '2024-01-01' });
    expect(r.success).toBe(false);
  });
});

describe('editar (parcial)', () => {
  // Regresión: con defaults en el esquema parcial, editar solo el título despublicaba el proyecto.
  it('no inventa valores que no se enviaron', () => {
    expect(updateProjectSchema.parse({ title: 'Nuevo' })).toEqual({ title: 'Nuevo' });
    expect(updateProfileSchema.parse({})).toEqual({});
  });

  it('permite poner null para borrar un opcional', () => {
    expect(updateProjectSchema.parse({ demoUrl: null })).toEqual({ demoUrl: null });
  });
});

describe('claves de archivo', () => {
  it('solo acepta la carpeta y la forma que genera la API', () => {
    expect(storageKeySchema('projects').safeParse(`projects/${UUID}.png`).success).toBe(true);
    expect(storageKeySchema('projects').safeParse(`blogs/${UUID}.png`).success).toBe(false);
    expect(storageKeySchema('projects').safeParse(`projects/../../etc/passwd`).success).toBe(false);
    expect(storageKeySchema('projects').safeParse(`projects/${UUID}.svg`).success).toBe(false);
  });
});

describe('lectura', () => {
  it('limita el tamaño de página', () => {
    expect(projectListOptionsSchema.safeParse({ limit: MAX_LIMIT }).success).toBe(true);
    expect(projectListOptionsSchema.safeParse({ limit: MAX_LIMIT + 1 }).success).toBe(false);
    expect(projectListOptionsSchema.safeParse({ offset: -1 }).success).toBe(false);
  });

  it('solo deja ordenar por campos conocidos', () => {
    expect(projectListOptionsSchema.safeParse({ orderBy: { field: 'priority', direction: 'asc' } }).success).toBe(true);
    expect(projectListOptionsSchema.safeParse({ orderBy: { field: 'password', direction: 'asc' } }).success).toBe(false);
  });
});

describe('login', () => {
  it('normaliza el correo', () => {
    expect(loginSchema.parse({ email: '  Admin@Example.COM ', password: 'x' }).email).toBe('admin@example.com');
  });
});
