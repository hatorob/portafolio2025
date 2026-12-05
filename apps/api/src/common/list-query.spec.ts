import { DEFAULT_LIMIT } from '@portafolio/shared';
import { describe, expect, it } from 'vitest';
import { pageArgs } from './list-query.js';

describe('pageArgs', () => {
  it('sin opciones: más recientes primero, límite por defecto y desempate por id', () => {
    expect(pageArgs(undefined, [])).toEqual({ orderBy: [{ createdAt: 'desc' }, { id: 'asc' }], take: DEFAULT_LIMIT, skip: 0 });
    expect(pageArgs(null, [])).toEqual(pageArgs(undefined, []));
  });

  it('ordena por el campo pedido y desempata por id', () => {
    expect(pageArgs({ orderBy: { field: 'priority', direction: 'asc' } }, []).orderBy).toEqual([{ priority: 'asc' }, { id: 'asc' }]);
  });

  it('manda los nulos al final solo en los campos que admiten nulos', () => {
    const nullable = ['publishedAt'];
    expect(pageArgs({ orderBy: { field: 'publishedAt', direction: 'desc' } }, nullable).orderBy[0]).toEqual({ publishedAt: { sort: 'desc', nulls: 'last' } });
    expect(pageArgs({ orderBy: { field: 'title', direction: 'desc' } }, nullable).orderBy[0]).toEqual({ title: 'desc' });
  });

  it('respeta limit y offset', () => {
    expect(pageArgs({ limit: 5, offset: 10 }, [])).toMatchObject({ take: 5, skip: 10 });
  });
});
