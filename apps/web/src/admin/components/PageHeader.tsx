import type { ReactNode } from 'react'
import './admin.scss'

/** Título de cada página del panel, con su acción principal («Crear proyecto»). */
export function PageHeader({ titulo, descripcion, accion }: { titulo: string; descripcion?: string; accion?: ReactNode }) {
  return (
    <header className="admin-cabecera">
      <div>
        <h1 className="admin-cabecera__titulo">{titulo}</h1>
        {descripcion && <p className="admin-cabecera__texto">{descripcion}</p>}
      </div>
      {accion}
    </header>
  )
}
