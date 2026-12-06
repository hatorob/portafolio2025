// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { typewriterPace, useTypewriter } from './useTypewriter'

const reduced = (on: boolean) => vi.stubGlobal('matchMedia', () => ({ matches: on }))

beforeEach(() => { vi.useFakeTimers(); reduced(false) })
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

describe('useTypewriter', () => {
  it('escribe en orden y termina en el texto final', () => {
    const { result } = renderHook(() => useTypewriter(['ab', 'cd']))
    expect(result.current.texts).toEqual(['', ''])
    expect(result.current.done).toBe(false)
    act(() => { vi.advanceTimersByTime(80) })
    expect(result.current.texts[0]).toBe('ab')
    expect(result.current.texts[1]).toBe('')
    expect(result.current.active).toBe(0)
    act(() => { vi.advanceTimersByTime(2000) })
    expect(result.current.texts).toEqual(['ab', 'cd'])
    expect(result.current.active).toBe(1)
    expect(result.current.done).toBe(true)
  })

  it('con movimiento reducido devuelve el texto final de inmediato', () => {
    reduced(true)
    const { result } = renderHook(() => useTypewriter(['hola', 'mundo']))
    expect(result.current.texts).toEqual(['hola', 'mundo'])
    expect(result.current.done).toBe(true)
  })

  it('con onceKey no se repite al volver a montar', () => {
    const first = renderHook(() => useTypewriter(['uno'], { onceKey: 'prueba-once' }))
    act(() => { vi.advanceTimersByTime(3000) })
    expect(first.result.current.done).toBe(true)
    first.unmount()
    const second = renderHook(() => useTypewriter(['uno'], { onceKey: 'prueba-once' }))
    expect(second.result.current.texts).toEqual(['uno'])
    expect(second.result.current.done).toBe(true)
  })

  it('sin enabled muestra el texto final y no cuenta como terminado', () => {
    const { result } = renderHook(() => useTypewriter(['hola'], { enabled: false }))
    expect(result.current.texts).toEqual(['hola'])
    expect(result.current.done).toBe(false)
  })

  it('el ritmo no pasa del máximo', () => {
    const largo = ['x'.repeat(300), 'y'.repeat(300)]
    expect(typewriterPace(largo, 25, 150, 2000).total).toBeLessThanOrEqual(2000)
    expect(typewriterPace(['abc'], 25, 150, 800).total).toBe(75)
    const { result } = renderHook(() => useTypewriter(largo, { maxMs: 800 }))
    act(() => { vi.advanceTimersByTime(900) })
    expect(result.current.done).toBe(true)
  })
})
