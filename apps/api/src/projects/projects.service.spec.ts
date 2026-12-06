import type { AuthUser } from '@portafolio/shared';
import { describe, expect, it, vi } from 'vitest';
import type { Project } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { assertPeriodInOrder, ProjectsService, projectView, projectWhere } from './projects.service.js';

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
    const project = { findMany: vi.fn().mockResolvedValue([row]), findFirst: vi.fn().mockResolvedValue(row), create: vi.fn().mockResolvedValue(row), update: vi.fn().mockResolvedValue(row), findUnique: vi.fn().mockResolvedValue(row) };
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

  it('create/update: el periodo llega como Date y la galería como JSON; null borra el periodo', async () => {
    const { project, service } = setup();
    const gallery = [{ imageKey: 'projects/123e4567-e89b-42d3-a456-426614174000.png', alt: 'Portada', caption: null }];
    await service.update('p1', { periodStart: '2026-01-05', periodEnd: null, gallery });
    expect(project.update).toHaveBeenLastCalledWith({ where: { id: 'p1' }, data: { periodStart: new Date('2026-01-05'), periodEnd: null, gallery } });
    await service.create({ title: 't', slug: 's', shortDescription: 'd', skills: [], featured: false, published: false, priority: 0, contributions: [], results: [], gallery: [] });
    expect(project.create).toHaveBeenLastCalledWith({ data: expect.objectContaining({ gallery: [], contributions: [] }) });
  });

  it('update: un periodo que termina antes de empezar se rechaza contra lo guardado', async () => {
    const { project, service } = setup();
    project.findUnique.mockResolvedValue({ ...row, periodStart: new Date('2026-06-01'), periodEnd: null });
    await expect(service.update('p1', { periodEnd: '2026-01-01' })).rejects.toThrow('periodEnd');
    expect(project.update).not.toHaveBeenCalled();
    await expect(service.update('p1', { periodEnd: '2026-09-01' })).resolves.toBeDefined();
  });
});

describe('projectView (caso de estudio)', () => {
  it('un proyecto sin datos nuevos devuelve periodo nulo y galería vacía', () => {
    expect(projectView(row, true)).toMatchObject({ periodStart: null, periodEnd: null, gallery: [] });
  });
  it('el periodo sale como AAAA-MM-DD', () => {
    expect(projectView({ ...row, periodStart: new Date('2026-01-05'), periodEnd: new Date('2026-09-30') } as Project, false)).toMatchObject({ periodStart: '2026-01-05', periodEnd: '2026-09-30' });
  });
});

describe('assertPeriodInOrder', () => {
  it('sin una de las dos fechas no hay nada que comparar', () => {
    expect(() => assertPeriodInOrder({ periodStart: null, periodEnd: null }, { periodEnd: '2020-01-01' })).not.toThrow();
  });
});
