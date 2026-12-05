import type { ReactNode } from 'react'
import './Section.scss'

/** Sección con contenedor de 1200 px; `etiqueta` es el id del título que la nombra (aria-labelledby). */
export function Section({ id, etiqueta, children }: { id?: string; etiqueta: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={etiqueta} className="ui-seccion">
      <div className="ui-seccion__contenedor">{children}</div>
    </section>
  )
}
