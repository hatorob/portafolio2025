import type { ReactNode } from 'react'
import './Pill.scss'

/** Píldora de estado: `senal` solo para algo con significado (disponible, trabajo actual); `aviso` con moderación. */
export function Pill({ tono = 'neutro', children }: { tono?: 'neutro' | 'senal' | 'aviso'; children: ReactNode }) {
  return <span className={`ui-pill ui-pill--${tono}`}>{children}</span>
}
