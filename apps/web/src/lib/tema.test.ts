// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { applyHead } from './head'
import { applyAccent, applyStoredAccent, isAccent } from './theme'

beforeEach(() => {
  localStorage.clear()
  document.documentElement.removeAttribute('style')
  document.head.querySelectorAll('meta').forEach((m) => m.remove())
})

describe('tema (acento)', () => {
  it('aplica un acento permitido y lo recuerda para la próxima visita', () => {
    applyAccent('#8B7CF6')
    expect(document.documentElement.style.getPropertyValue('--color-acento')).toBe('#8B7CF6')
    document.documentElement.removeAttribute('style')
    applyStoredAccent()
    expect(document.documentElement.style.getPropertyValue('--color-acento')).toBe('#8B7CF6')
  })

  it('un valor que no está en la lista no se aplica, ni de la red ni del almacenamiento', () => {
    applyAccent('red; background: url(x)')
    expect(document.documentElement.style.getPropertyValue('--color-acento')).toBe('')
    localStorage.setItem('acento', 'url(javascript:alert(1))')
    applyStoredAccent()
    expect(document.documentElement.style.getPropertyValue('--color-acento')).toBe('')
    expect(isAccent('#2DD4F0')).toBe(true)
  })
})

describe('cabecera del documento (SEO)', () => {
  const meta = (attr: string, key: string) => document.head.querySelector(`meta[${attr}="${key}"]`)?.getAttribute('content')

  it('pone título, descripción y Open Graph, y actualiza en vez de duplicar', () => {
    applyHead({ title: 'Inicio', description: 'Texto', image: 'https://x.test/a.png' })
    applyHead({ title: 'Otro', description: 'Nuevo', image: 'https://x.test/a.png' })
    expect(document.title).toBe('Otro')
    expect(meta('name', 'description')).toBe('Nuevo')
    expect(meta('property', 'og:title')).toBe('Otro')
    expect(meta('property', 'og:image')).toBe('https://x.test/a.png')
    expect(meta('name', 'twitter:card')).toBe('summary_large_image')
    expect(document.head.querySelectorAll('meta[name="description"]')).toHaveLength(1)
  })

  it('sin imagen quita og:image y usa la tarjeta pequeña', () => {
    applyHead({ title: 'A', description: 'B', image: 'https://x.test/a.png' })
    applyHead({ title: 'A', description: 'B' })
    expect(meta('property', 'og:image')).toBeUndefined()
    expect(meta('name', 'twitter:card')).toBe('summary')
  })
})
