import type { ReactNode } from 'react'

/** Marco de navegador hecho con CSS: barra con tres puntos y el dominio. Es el único elemento de la página con resplandor. */
export function BrowserFrame({ host, children }: { host?: string | null; children: ReactNode }) {
  return (
    <div className="marco">
      <div className="marco__barra" aria-hidden="true">
        <span className="marco__puntos"><i /><i /><i /></span>
        {host && <span className="marco__host">{host}</span>}
      </div>
      {children}
    </div>
  )
}
