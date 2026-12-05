import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// Lee los tokens reales de _tokens.scss: si alguien cambia un color, el contraste se vuelve a comprobar.
const scss = readFileSync(new URL('./base/_tokens.scss', import.meta.url), 'utf8')
const color = (nombre: string) => {
  const m = scss.match(new RegExp(`--color-${nombre}:\\s*#([0-9a-f]{6})`, 'i'))
  if (!m) throw new Error(`Falta --color-${nombre}`)
  return m[1]
}

const luminancia = (hex: string) => {
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contraste = (a: string, b: string) => {
  const [x, y] = [luminancia(color(a)), luminancia(color(b))].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

const fondos = ['fondo', 'superficie', 'superficie-2', 'superficie-hundida']

describe('contraste de los tokens (WCAG)', () => {
  const textos = ['texto', 'texto-suave', 'texto-apagado', 'acento', 'senal', 'aviso', 'error']
  for (const t of textos) {
    for (const f of fondos) {
      it(`texto ${t} sobre ${f} ≥ 4,5:1`, () => expect(contraste(t, f)).toBeGreaterThanOrEqual(4.5))
    }
  }
  it('texto sobre acento ≥ 4,5:1', () => expect(contraste('sobre-acento', 'acento')).toBeGreaterThanOrEqual(4.5))
  for (const f of ['fondo', 'superficie', 'superficie-hundida']) {
    it(`borde de control sobre ${f} ≥ 3:1`, () => expect(contraste('borde-control', f)).toBeGreaterThanOrEqual(3))
  }
  it('el borde decorativo no se usa para identificar controles (queda bajo 3:1)', () => {
    expect(contraste('borde-campo', 'superficie-hundida')).toBeLessThan(3)
  })
})
