import type { ElementType, ReactNode } from 'react'
import './Card.scss'

/** Superficie con borde y radio del sistema. `as` permite usar article, li, etc. */
export function Card({ as: Etiqueta = 'div', children, className }: { as?: ElementType; children: ReactNode; className?: string }) {
  return <Etiqueta className={`ui-card ${className ?? ''}`.trim()}>{children}</Etiqueta>
}
