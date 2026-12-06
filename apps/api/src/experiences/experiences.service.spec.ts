import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { Experience } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { assertDatesInOrder, experienceView, experienceWhere, ExperiencesService } from './experiences.service.js';

const stored = { id: 'e1', dateInit: new Date('2024-03-01'), dateEnd: null, current: true } as Experience;

describe('experienceView', () => {
  it('entrega las fechas como AAAA-MM-DD y conserva el null de un trabajo actual', () => {
    const v = experienceView({ ...stored, dateEnd: new Date('2025-01-31') });
    expect(v.dateInit).toBe('2024-03-01');
    expect(v.dateEnd).toBe('2025-01-31');
    expect(experienceView(stored).dateEnd).toBeNull();
  });
});

describe('experienceWhere', () => {
  it('filtra por current solo si se pide (false también cuenta)', () => {
    expect(experienceWhere(undefined)).toEqual({});
    expect(experienceWhere({ current: false })).toEqual({ current: false });
  });
});

describe('assertDatesInOrder', () => {
  const view = { dateInit: '2024-03-01', dateEnd: '2024-06-01' };

  it('rechaza un fin anterior al inicio guardado (update con una sola fecha)', () => {
    expect(() => assertDatesInOrder(view, { dateEnd: '2024-01-01' })).toThrow(BadRequestException);
  });

  it('rechaza un inicio nuevo posterior al fin guardado', () => {
    expect(() => assertDatesInOrder(view, { dateInit: '2024-12-01' })).toThrow(BadRequestException);
  });

  it('acepta fechas en orden, el mismo día, y borrar el fin con null', () => {
    expect(() => assertDatesInOrder(view, { dateEnd: '2024-03-01' })).not.toThrow();
    expect(() => assertDatesInOrder(view, { dateInit: '2024-04-01', dateEnd: '2024-05-01' })).not.toThrow();
    expect(() => assertDatesInOrder(view, { dateInit: '2030-01-01', dateEnd: null })).not.toThrow();
  });
});

describe('ExperiencesService', () => {
  it('list: ordena por dateEnd con los trabajos actuales (sin fin) al final', async () => {
    const experience = { findMany: vi.fn().mockResolvedValue([stored]) };
    const [first] = await new ExperiencesService({ experience } as unknown as PrismaService).list({ orderBy: { field: 'dateEnd', direction: 'desc' } });
    expect(experience.findMany).toHaveBeenCalledWith({ where: {}, orderBy: [{ dateEnd: { sort: 'desc', nulls: 'last' } }, { id: 'asc' }], take: 50, skip: 0 });
    expect(first?.dateInit).toBe('2024-03-01');
  });

  it('update: no guarda si la fecha deja el rango al revés', async () => {
    const experience = { findUniqueOrThrow: vi.fn().mockResolvedValue({ ...stored, dateEnd: new Date('2024-06-01') }), update: vi.fn() };
    await expect(new ExperiencesService({ experience } as unknown as PrismaService).update('e1', { dateEnd: '2024-01-01' })).rejects.toThrow(BadRequestException);
    expect(experience.update).not.toHaveBeenCalled();
  });

  it('create: las fechas llegan a la base como Date', async () => {
    const experience = { create: vi.fn().mockResolvedValue(stored) };
    await new ExperiencesService({ experience } as unknown as PrismaService).create({
      company: 'ACME', role: 'Dev', responsibilities: [], skills: [], current: false, showInTerminal: false, dateInit: '2024-03-01', dateEnd: '2024-06-01',
    });
    expect(experience.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ dateInit: new Date('2024-03-01'), dateEnd: new Date('2024-06-01') }),
    });
  });
});
