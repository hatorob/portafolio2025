import { Link } from 'react-router-dom'
import type { Project } from '../../../core/domain/entities'
import { useStorageUrl } from '../../hooks/storage/useStorageUrl'

function Destino({ project, sentido }: { project: Project; sentido: 'anterior' | 'siguiente' }) {
  const image = useStorageUrl(project.imageKey)
  return (
    <Link to={`/proyectos/${project.slug}`} className={`navproy__enlace navproy__enlace--${sentido}`} rel={sentido === 'anterior' ? 'prev' : 'next'}>
      {image ? <img src={image} alt="" loading="lazy" width={96} height={60} /> : <span className="navproy__vacio" aria-hidden="true" />}
      <span className="navproy__texto">
        <span className="navproy__etiqueta">{sentido === 'anterior' ? '← Anterior' : 'Siguiente →'}</span>
        <span className="navproy__titulo">{project.title}</span>
      </span>
    </Link>
  )
}

/** Anterior y siguiente dentro del mismo tipo y con el orden del listado. */
export function ProjectNav({ prev, next }: { prev: Project | null; next: Project | null }) {
  if (!prev && !next) return null
  return (
    <nav className="navproy" aria-label="Otros proyectos">
      {prev ? <Destino project={prev} sentido="anterior" /> : <span />}
      {next ? <Destino project={next} sentido="siguiente" /> : <span />}
    </nav>
  )
}
