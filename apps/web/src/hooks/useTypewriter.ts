import { useEffect, useMemo, useState } from 'react'

export interface TypewriterOptions {
  /** Milisegundos por carácter (se acelera si el texto no cabe en maxMs). */
  charMs?: number
  /** Pausa entre líneas. */
  pauseMs?: number
  /** Duración total máxima de la escritura. */
  maxMs?: number
  /** Si se da, la escritura se hace una sola vez por carga de página con esa clave; después sale el texto final. */
  onceKey?: string
  /** Mientras sea false no escribe: devuelve el texto final (nada queda oculto). */
  enabled?: boolean
}

export interface TypewriterState {
  texts: string[]
  /** Línea en curso (donde va el cursor); al terminar, la última. */
  active: number
  done: boolean
}

const played = new Set<string>()
const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Ritmo efectivo: nunca pasa de maxMs en total, acelerando los caracteres (y recortando pausas si hace falta). */
export function typewriterPace(lines: readonly string[], charMs: number, pauseMs: number, maxMs: number) {
  const gaps = Math.max(0, lines.length - 1)
  const pause = gaps > 0 ? Math.min(pauseMs, (maxMs * 0.3) / gaps) : 0
  const chars = lines.reduce((n, l) => n + l.length, 0)
  const cm = chars > 0 ? Math.min(charMs, (maxMs - pause * gaps) / chars) : charMs
  return { cm, pause, total: chars * cm + pause * gaps }
}

/** Texto visible de cada línea tras `t` ms. */
export function typewriterAt(lines: readonly string[], t: number, cm: number, pause: number) {
  let start = 0
  let active = 0
  const texts = lines.map((line, i) => {
    const n = Math.min(line.length, Math.max(0, Math.floor((t - start) / cm)))
    if (t >= start) active = i
    start += line.length * cm + pause
    return line.slice(0, n)
  })
  return { texts, active }
}

/** Escribe varias líneas una tras otra. Con movimiento reducido, o si ya se escribió (onceKey), devuelve el texto final de inmediato. */
export function useTypewriter(lines: readonly string[], { charMs = 25, pauseMs = 150, maxMs = 2000, onceKey, enabled = true }: TypewriterOptions = {}): TypewriterState {
  const key = lines.join('\n')
  const pace = useMemo(() => typewriterPace(lines, charMs, pauseMs, maxMs), [key, charMs, pauseMs, maxMs]) // eslint-disable-line react-hooks/exhaustive-deps
  const skip = () => reducedMotion() || (onceKey !== undefined && played.has(onceKey))
  const [t, setT] = useState(() => (skip() ? Infinity : 0))

  useEffect(() => {
    if (!enabled) return
    if (skip()) { setT(Infinity); return }
    setT(0)
    const t0 = Date.now()
    const id = setInterval(() => {
      const e = Date.now() - t0
      if (e < pace.total) return setT(e)
      clearInterval(id)
      if (onceKey !== undefined) played.add(onceKey)
      setT(Infinity)
    }, 40)
    return () => clearInterval(id)
  }, [key, enabled, pace, onceKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const at = enabled ? t : Infinity
  const { texts, active } = typewriterAt(lines, at, pace.cm, pace.pause)
  return { texts, active, done: enabled && at >= pace.total }
}
