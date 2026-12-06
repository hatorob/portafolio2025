import { describe, expect, it } from 'vitest';
import { toData } from './site.service.js';

describe('toData (sitio)', () => {
  it('sin stats ni sections no los toca (edición parcial)', () => {
    const data = toData({ heroKicker: 'Hola' });
    expect(data).toEqual({ heroKicker: 'Hola' });
    expect('stats' in data).toBe(false);
    expect('sections' in data).toBe(false);
  });

  it('stats se reemplaza completo, incluso vacío', () => {
    expect(toData({ stats: [] }).stats).toEqual([]);
    expect(toData({ stats: [{ value: '6+', label: 'años' }] }).stats).toEqual([{ value: '6+', label: 'años' }]);
  });

  it('ogImageKey null llega tal cual para quitar la imagen', () => {
    expect(toData({ ogImageKey: null }).ogImageKey).toBeNull();
  });
});
