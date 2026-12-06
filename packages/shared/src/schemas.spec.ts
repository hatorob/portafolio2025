import { describe, expect, it } from 'vitest';
import {
  MAX_LIMIT,
  createExperienceSchema,
  createProjectSchema,
  loginSchema,
  projectListOptionsSchema,
  storageKeySchema,
  createSkillGroupSchema,
  updateSiteContentSchema,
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

  it('caso de estudio: opcional, con listas vacías por defecto y límites', () => {
    const base = { title: 'x', slug: 'x', shortDescription: 'y' };
    const key = 'projects/123e4567-e89b-42d3-a456-426614174000.png';
    expect(createProjectSchema.parse(base)).toMatchObject({ contributions: [], results: [], gallery: [] });
    expect(createProjectSchema.safeParse({ ...base, gallery: [{ imageKey: key, alt: 'Portada' }] }).success).toBe(true);
    expect(createProjectSchema.safeParse({ ...base, gallery: [{ imageKey: key, alt: '' }] }).success).toBe(false);
    expect(createProjectSchema.safeParse({ ...base, gallery: [{ imageKey: 'blogs/123e4567-e89b-42d3-a456-426614174000.png', alt: 'x' }] }).success).toBe(false);
    expect(createProjectSchema.safeParse({ ...base, gallery: Array.from({ length: 13 }, () => ({ imageKey: key, alt: 'x' })) }).success).toBe(false);
    expect(createProjectSchema.safeParse({ ...base, contributions: Array.from({ length: 13 }, () => 'x') }).success).toBe(false);
    expect(createProjectSchema.safeParse({ ...base, periodStart: '2026-06-01', periodEnd: '2026-01-01' }).success).toBe(false);
    expect(createProjectSchema.safeParse({ ...base, periodStart: '2026-06-01' }).success).toBe(true);
  });

  it('rechaza una experiencia que termina antes de empezar', () => {
    const r = createExperienceSchema.safeParse({ company: 'A', role: 'B', dateInit: '2024-05-01', dateEnd: '2024-01-01' });
    expect(r.success).toBe(false);
  });

  it('terminal: por defecto no se muestra; el texto propio admite hasta 40 caracteres', () => {
    const base = { company: 'A', role: 'B', dateInit: '2024-05-01' };
    expect(createExperienceSchema.parse(base).showInTerminal).toBe(false);
    expect(createExperienceSchema.safeParse({ ...base, showInTerminal: true, terminalLabel: 'Desarrollo backend' }).success).toBe(true);
    expect(createExperienceSchema.safeParse({ ...base, terminalLabel: 'x'.repeat(41) }).success).toBe(false);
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

describe('sitio', () => {
  const seccion = { visible: true, navLabel: 'Inicio', kicker: 'k', title: 't', titleHighlight: '', subtitle: '' };
  const secciones = { experience: seccion, projects: seccion, skills: seccion, blog: seccion, contact: seccion };

  it('admite una edición parcial y rechaza más de 4 cifras', () => {
    expect(updateSiteContentSchema.safeParse({ heroKicker: 'Hola' }).success).toBe(true);
    const cifras = Array.from({ length: 5 }, () => ({ value: '1', label: 'x' }));
    expect(updateSiteContentSchema.safeParse({ stats: cifras }).success).toBe(false);
  });

  it('rechaza un acento fuera de la lista y exige las cinco secciones', () => {
    expect(updateSiteContentSchema.safeParse({ accent: '#FF00FF' }).success).toBe(false);
    expect(updateSiteContentSchema.safeParse({ accent: '#8B7CF6' }).success).toBe(true);
    expect(updateSiteContentSchema.safeParse({ sections: secciones }).success).toBe(true);
    expect(updateSiteContentSchema.safeParse({ sections: { experience: seccion } }).success).toBe(false);
  });

  it('la imagen Open Graph solo puede ser de la carpeta site', () => {
    expect(updateSiteContentSchema.safeParse({ ogImageKey: `projects/${UUID}.png` }).success).toBe(false);
    expect(updateSiteContentSchema.safeParse({ ogImageKey: `site/${UUID}.png` }).success).toBe(true);
  });

  it('un grupo de habilidades nuevo lleva orden e items por defecto', () => {
    expect(createSkillGroupSchema.parse({ name: 'Frontend' })).toEqual({ name: 'Frontend', order: 0, items: [] });
  });

  it('impact se acepta en un proyecto y se limita a 200 caracteres', () => {
    expect(updateProjectSchema.safeParse({ impact: '-40 % en tiempo' }).success).toBe(true);
    expect(updateProjectSchema.safeParse({ impact: 'x'.repeat(201) }).success).toBe(false);
  });
});
