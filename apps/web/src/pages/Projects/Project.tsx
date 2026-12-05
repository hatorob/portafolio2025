import { Link, useParams } from 'react-router-dom'
import { Chip, Section, SectionHeader, StatusBlock } from '../../components/ui'
import { useProjects } from '../../hooks/projects/useProjects'
import { usePageHead } from '../../hooks/site/usePageHead'
import { useStorageUrl } from '../../hooks/storage/useStorageUrl'
import { NotFound } from '../NotFound/NotFound'
import './Project.scss'

const external = { target: '_blank', rel: 'noopener noreferrer' } as const

export const Project = () => {
  const { slug } = useParams()
  const { data, isLoading, isError, refetch } = useProjects({ filter: { slug, published: true } })
  const project = data?.[0]
  const image = useStorageUrl(project?.imageKey)
  usePageHead(project ? { title: project.title, description: project.shortDescription } : undefined)

  if (isLoading) return <Section etiqueta="titulo-proyecto"><h1 id="titulo-proyecto" className="visually-hidden">Proyecto</h1><StatusBlock estado="cargando" /></Section>
  if (isError) return <Section etiqueta="titulo-proyecto"><h1 id="titulo-proyecto" className="visually-hidden">Proyecto</h1><StatusBlock estado="error" alReintentar={() => refetch()} /></Section>
  if (!project) return <NotFound message="Este proyecto no existe o todavía no está publicado." />

  return (
    <Section etiqueta="titulo-proyecto">
      <article className="detalle">
        <Link to="/proyectos" className="detalle__volver">← Todos los proyectos</Link>
        <SectionHeader id="titulo-proyecto" nivel={1} kicker={project.type === 'ACADEMIC' ? 'Proyecto académico' : 'Proyecto profesional'} titulo={project.title} subtitulo={project.shortDescription} />
        {image && <img className="detalle__imagen" src={image} alt="" width={1200} height={600} />}
        {project.impact && <p className="detalle__impacto"><span aria-hidden="true">→ </span>{project.impact}</p>}
        {project.skills.length > 0 && (
          <ul className="detalle__etiquetas" aria-label="Tecnologías">{project.skills.map((s) => <li key={s}><Chip>{s}</Chip></li>)}</ul>
        )}
        <div className="detalle__enlaces">
          {project.demoUrl && <a className="ui-boton ui-boton--primario" href={project.demoUrl} {...external}>Demo ↗</a>}
          {project.repoUrl && <a className="ui-boton ui-boton--secundario" href={project.repoUrl} {...external}>Código ↗</a>}
        </div>
      </article>
    </Section>
  )
}
