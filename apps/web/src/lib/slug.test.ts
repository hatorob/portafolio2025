import { describe, expect, it } from 'vitest'
import { slugify } from './slug'

describe('slugify', () => {
  it('quita acentos, pasa a minúsculas y une con guiones', () => {
    expect(slugify('Cómo organizo mi API en Node.js')).toBe('como-organizo-mi-api-en-node-js')
    expect(slugify('  ¡Migración a React!  ')).toBe('migracion-a-react')
    expect(slugify('Año 2026 — Ñandú')).toBe('ano-2026-nandu')
  })
  it('sin letras ni números queda vacío y se limita a 120 caracteres sin guion final', () => {
    expect(slugify('¿¡!?')).toBe('')
    const long = slugify('palabra '.repeat(40))
    expect(long.length).toBeLessThanOrEqual(120)
    expect(long.endsWith('-')).toBe(false)
  })
})
