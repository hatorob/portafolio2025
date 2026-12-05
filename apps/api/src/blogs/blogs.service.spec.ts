import type { AuthUser } from '@portafolio/shared';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { BlogsService, blogWhere } from './blogs.service.js';

const admin: AuthUser = { id: 'u1', email: 'a@a.com', role: 'ADMIN' };

describe('blogWhere', () => {
  it('quien no es ADMIN solo ve lo publicado, aunque pida lo contrario', () => {
    expect(blogWhere(undefined, false)).toEqual({ published: true });
    expect(blogWhere({ published: false }, false)).toEqual({ published: true });
  });

  it('el ADMIN ve todo, o filtra por published si lo pide', () => {
    expect(blogWhere(undefined, true)).toEqual({});
    expect(blogWhere({ published: false }, true)).toEqual({ published: false });
  });

  it('combina slug, skills y búsqueda por título', () => {
    expect(blogWhere({ slug: 'hola', skills: ['a'], search: 'Hola' }, true)).toEqual({
      slug: 'hola',
      skills: { hasSome: ['a'] },
      title: { contains: 'Hola', mode: 'insensitive' },
    });
  });
});

describe('BlogsService', () => {
  it('get: el anónimo no lee un blog sin publicar; el ADMIN sí', async () => {
    const blog = { findFirst: vi.fn().mockResolvedValue(null) };
    const service = new BlogsService({ blog } as unknown as PrismaService);
    await service.get('b1');
    expect(blog.findFirst).toHaveBeenLastCalledWith({ where: { id: 'b1', published: true } });
    await service.get('b1', admin);
    expect(blog.findFirst).toHaveBeenLastCalledWith({ where: { id: 'b1' } });
  });

  it('list: orden por publishedAt con nulos al final y pagina en la base', async () => {
    const blog = { findMany: vi.fn().mockResolvedValue([]) };
    await new BlogsService({ blog } as unknown as PrismaService).list({ orderBy: { field: 'publishedAt', direction: 'asc' } }, admin);
    expect(blog.findMany).toHaveBeenCalledWith({ where: {}, orderBy: [{ publishedAt: { sort: 'asc', nulls: 'last' } }, { id: 'asc' }], take: 50, skip: 0 });
  });
});
