import type { AuthUser } from '@portafolio/shared';
import { describe, expect, it, vi } from 'vitest';
import type { Project } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { ProjectsService, projectView, projectWhere } from './projects.service.js';

const admin: AuthUser = { id: 'u1', email: 'a@a.com', role: 'ADMIN' };
const row = { id: 'p1', adminEmail: 'dueño@correo.com', published: false } as Project;

describe('projectWhere', () => {
  it('quien no es ADMIN solo ve lo publicado, aunque pida lo contrario', () => {
    expect(projectWhere(undefined, false)).toEqual({ published: true });
    expect(projectWhere({ published: false }, false)).toEqual({ published: true });
  });

  it('el ADMIN ve todo, o filtra por published si lo pide', () => {
    expect(projectWhere(undefined, true)).toEqual({});
    expect(projectWhere({ published: false }, true)).toEqual({ published: false });
  });

  it('combina los filtros con AND; skills busca al menos una y search no distingue mayúsculas', () => {
    expect(projectWhere({ type: 'ACADEMIC', skills: ['react', 'node'], slug: 'x', featured: true, search: 'api' }, true)).toEqual({
      type: 'ACADEMIC',
      skills: { hasSome: ['react', 'node'] },
      slug: 'x',
      featured: true,
      title: { contains: 'api', mode: 'insensitive' },
    });
  });

  it('una lista de skills vacía no filtra', () => {
    expect(projectWhere({ skills: [] }, true)).toEqual({});
  });
});

describe('projectView', () => {
  it('oculta adminEmail a quien no es ADMIN', () => {
    expect(projectView(row, false).adminEmail).toBeNull();
    expect(projectView(row, true).adminEmail).toBe('dueño@correo.com');
  });
});

describe('ProjectsService', () => {
  const setup = () => {
    const project = { findMany: vi.fn().mockResolvedValue([row]), findFirst: vi.fn().mockResolvedValue(row), create: vi.fn(), update: vi.fn() };
    return { project, service: new ProjectsService({ project } as unknown as PrismaService) };
  };

  it('list: filtra por published para el anónimo, pagina y no filtra el correo', async () => {
    const { project, service } = setup();
    const [first] = await service.list({ limit: 5, offset: 10, orderBy: { field: 'publishedAt', direction: 'desc' } });
    expect(project.findMany).toHaveBeenCalledWith({
      where: { published: true },
      orderBy: [{ publishedAt: { sort: 'desc', nulls: 'last' } }, { id: 'asc' }],
      take: 5,
      skip: 10,
    });
    expect(first?.adminEmail).toBeNull();
  });

  it('get: el anónimo no puede leer un proyecto sin publicar; el ADMIN sí', async () => {
    const { project, service } = setup();
    await service.get('p1');
    expect(project.findFirst).toHaveBeenLastCalledWith({ where: { id: 'p1', published: true } });
    await service.get('p1', admin);
    expect(project.findFirst).toHaveBeenLastCalledWith({ where: { id: 'p1' } });
  });

  it('create/update: publishedAt llega como Date; null lo borra; sin enviarlo no se toca', async () => {
    const { project, service } = setup();
    await service.update('p1', { publishedAt: '2026-01-02T03:04:05.000Z' });
    expect(project.update).toHaveBeenLastCalledWith({ where: { id: 'p1' }, data: { publishedAt: new Date('2026-01-02T03:04:05.000Z') } });
    await service.update('p1', { publishedAt: null });
    expect(project.update).toHaveBeenLastCalledWith({ where: { id: 'p1' }, data: { publishedAt: null } });
    await service.update('p1', { title: 'Nuevo' });
    expect(project.update).toHaveBeenLastCalledWith({ where: { id: 'p1' }, data: { title: 'Nuevo' } });
  });
});
