import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Project, ProjectType, SiteSection } from '../../../core/domain/entities'
import { useProjects } from '../../hooks/projects/useProjects'
import { useStorageUrl } from '../../hooks/storage/useStorageUrl'
import { Section, SectionHeader, StatusBlock } from '../ui'
import { Reveal } from './Reveal'
import './ProjectsSection.scss'

// "Profesionales" y "Académicos" son etiquetas de interfaz: los tipos son fijos en la API.
const TYPES: { type: ProjectType; label: string }[] = [
  { type: 'PROFESSIONAL', label: 'Profesionales' },
  { type: 'ACADEMIC', label: 'Académicos' },
]

const external = { target: '_blank', rel: 'noopener noreferrer' } as const

export function ProjectCard({ project: p }: { project: Project }) {
  const image = useStorageUrl(p.imageKey)
  return (
    <article className="proyecto">
      <div className="proyecto__imagen">
        {image ? <img src={image} alt="" loading="lazy" width={600} height={300} /> : <span className="proyecto__vacio" aria-hidden="true">{'</>'}</span>}
        {p.featured && <span className="proyecto__destacado">DESTACADO</span>}
      </div>
      <div className="proyecto__cuerpo">
        <h3 className="proyecto__titulo">{p.title}</h3>
        <p className="proyecto__descripcion">{p.shortDescription}</p>
        {p.impact && <p className="proyecto__impacto"><span aria-hidden="true">→ </span>{p.impact}</p>}
        {p.skills.length > 0 && (
          <ul className="proyecto__etiquetas">{p.skills.map((s) => <li key={s}>{s}</li>)}</ul>
        )}
        <div className="proyecto__enlaces">
          <Link to={`/proyectos/${p.slug}`} className="proyecto__ver">Ver proyecto →</Link>
          {p.demoUrl && <a href={p.demoUrl} {...external}>Demo ↗</a>}
          {p.repoUrl && <a href={p.repoUrl} {...external}>Código ↗</a>}
        </div>
      </div>
    </article>
  )
}

/** Proyectos publicados del tipo elegido; los destacados primero y, dentro de cada grupo, por prioridad. */
export function ProjectsSection({ section }: { section: SiteSection }) {
  const [type, setType] = useState<ProjectType>('PROFESSIONAL')
  const { data, isLoading, isError, refetch } = useProjects({
    filter: { type, published: true },
    limit: 6,
    orderBy: { field: 'priority', direction: 'asc' },
  })
  // sort es estable: se conserva el orden por prioridad que ya viene de la API.
  const projects = [...(data ?? [])].sort((a, b) => Number(b.featured) - Number(a.featured))

  return (
    <Section id="proyectos" etiqueta="titulo-proyectos">
      <div className="proyectos__cabecera">
        <SectionHeader id="titulo-proyectos" kicker={section.kicker} titulo={section.title} subtitulo={section.subtitle} />
        <div role="group" aria-label="Tipo de proyecto" className="proyectos__selector">
          {TYPES.map((t) => (
            <button key={t.type} type="button" aria-pressed={type === t.type} onClick={() => setType(t.type)}>{t.label}</button>
          ))}
        </div>
      </div>
      {isLoading ? <StatusBlock estado="cargando" />
        : isError ? <StatusBlock estado="error" alReintentar={() => refetch()} />
        : projects.length === 0 ? <StatusBlock estado="vacio" mensaje="Todavía no hay proyectos de este tipo." />
        : (
          <Reveal>
            <div className="proyectos__lista">{projects.map((p) => <ProjectCard key={p.id} project={p} />)}</div>
            <p className="proyectos__mas"><Link to="/proyectos">Ver todos los proyectos →</Link></p>
          </Reveal>
        )}
    </Section>
  )
}
