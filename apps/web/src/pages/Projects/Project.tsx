import { useId, useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Chip, Section, StatusBlock } from '../../components/ui'
import { BrowserFrame } from '../../components/proyecto/BrowserFrame'
import { ContactStrip } from '../../components/proyecto/ContactStrip'
import { Gallery } from '../../components/proyecto/Gallery'
import { ProjectNav } from '../../components/proyecto/ProjectNav'
import { useProjects } from '../../hooks/projects/useProjects'
import { usePageHead } from '../../hooks/site/usePageHead'
import { useSiteContent } from '../../hooks/site/useSiteContent'
import { useStorageUrl } from '../../hooks/storage/useStorageUrl'
import { hasCaseStudy, hostOf, neighbours, projectOrder, projectPeriod, projectYear, splitFigure } from '../../lib/proyecto'
import { canonicalSkills } from '../../lib/stack'
import { NotFound } from '../NotFound/NotFound'
import './Project.scss'

const external = { target: '_blank', rel: 'noopener noreferrer' } as const
const newTab = <span className="visually-hidden"> (se abre en otra pestaña)</span>
// Mismo recurso que el atributo HTML; React 18 solo lo conoce en minúsculas.
const priority = { fetchpriority: 'high' } as Record<string, string>

export const Project = () => {
  const { slug } = useParams()
  const { data, isLoading, isError, refetch } = useProjects({ filter: { slug, published: true } })
  const project = data?.[0]
  const image = useStorageUrl(project?.imageKey)
  const { data: site } = useSiteContent()
  const galleryId = useId()
  usePageHead(project ? { title: project.title, description: project.impact || project.shortDescription, imageKey: project.imageKey } : undefined)

  // Anterior y siguiente: mismo tipo y orden del listado (destacados primero, luego prioridad).
  const sameType = useProjects(project ? { filter: { type: project.type ?? undefined, published: true }, limit: 100, orderBy: { field: 'priority', direction: 'asc' } } : undefined)
  const near = useMemo(() => (project && sameType.data ? neighbours(projectOrder(sameType.data), project.id) : { prev: null, next: null }), [project, sameType.data])

  if (isLoading) return <Section etiqueta="titulo-proyecto"><h1 id="titulo-proyecto" className="visually-hidden">Proyecto</h1><StatusBlock estado="cargando" /></Section>
  if (isError) return <Section etiqueta="titulo-proyecto"><h1 id="titulo-proyecto" className="visually-hidden">Proyecto</h1><StatusBlock estado="error" alReintentar={() => refetch()} /></Section>
  if (!project) return <NotFound message="Este proyecto no existe o todavía no está publicado." />

  const skills = canonicalSkills(project.skills)
  const period = projectPeriod(project)
  const year = projectYear(project)
  const kind = project.type === 'ACADEMIC' ? 'Proyecto académico' : 'Proyecto profesional'
  const caseStudy = hasCaseStudy(project)
  const results = project.results ?? []
  const contributions = project.contributions ?? []
  const gallery = project.gallery ?? []
  // Cada fila de la ficha solo aparece si tiene dato.
  const facts: [string, string | null][] = [
    ['Cliente', project.client?.trim() || null],
    ['Rol', project.role?.trim() || null],
    ['Periodo', period],
    ['Tipo', project.type ? (project.type === 'ACADEMIC' ? 'Académico' : 'Profesional') : null],
  ]
  const shownFacts = facts.filter((f): f is [string, string] => !!f[1])
  // Sin frase de impacto, la descripción corta hace de entrada (salvo que ya sea el texto principal).
  const lead = project.impact || (caseStudy ? project.shortDescription : null)
  const hasLinks = !!project.demoUrl || !!project.repoUrl

  return (
    <article className="caso">
      <header className="caso__cabecera">
        <div className="caso__intro">
          <Link to="/proyectos" className="caso__volver">← Todos los proyectos</Link>
          <p className="caso__kicker">{kind}{year ? ` · ${year}` : ''}</p>
          <h1 className="caso__titulo">{project.title}</h1>
          {lead && <p className="caso__lead">{lead}</p>}
          {hasLinks && (
            <div className="caso__botones">
              {project.demoUrl && <a className="ui-boton ui-boton--primario" href={project.demoUrl} {...external}>Ver sitio ↗{newTab}</a>}
              {project.repoUrl && <a className="ui-boton ui-boton--secundario" href={project.repoUrl} {...external}>Código ↗{newTab}</a>}
            </div>
          )}
        </div>
        {(shownFacts.length > 0 || skills.length > 0) && (
          <aside className="ficha" aria-label="Ficha del proyecto">
            <dl className="ficha__lista">
              {shownFacts.map(([label, value]) => (
                <div key={label} className="ficha__fila"><dt>{label}</dt><dd>{value}</dd></div>
              ))}
              {skills.length > 0 && (
                <div className="ficha__fila"><dt>Stack</dt><dd><ul className="caso__etiquetas">{skills.map((s) => <li key={s}><Chip>{s}</Chip></li>)}</ul></dd></div>
              )}
            </dl>
          </aside>
        )}
      </header>

      {image && (
        <div className="caso__ancho">
          <BrowserFrame host={hostOf(project.demoUrl)}>
            <img className="marco__imagen" src={image} alt={`Portada de ${project.title}`} width={1200} height={750} {...priority} />
          </BrowserFrame>
        </div>
      )}

      <div className="caso__cuerpo">
        <div className="caso__texto">
          {caseStudy ? (
            <>
              {project.challenge?.trim() && <section><h2 className="caso__h2">El reto</h2><p className="caso__parrafo">{project.challenge}</p></section>}
              {contributions.length > 0 && <section><h2 className="caso__h2">Qué hice</h2><ul className="caso__lista">{contributions.map((c, i) => <li key={i}>{c}</li>)}</ul></section>}
              {results.length > 0 && (
                <section>
                  <h2 className="caso__h2">Resultado</h2>
                  <ul className="caso__lista">
                    {results.map((r, i) => {
                      const [figure, rest] = splitFigure(r)
                      return <li key={i}>{figure && <strong className="caso__cifra">{figure}</strong>}{rest}</li>
                    })}
                  </ul>
                </section>
              )}
            </>
          ) : (
            <p className="caso__parrafo">{project.shortDescription}</p>
          )}
        </div>
        {(skills.length > 0 || hasLinks) && (
          <aside className="caso__lateral" aria-label="Tecnologías y enlaces">
            {skills.length > 0 && (
              <section className="caso__tecnologias">
                <h2 className="caso__h3">Tecnologías</h2>
                <ul className="caso__etiquetas">{skills.map((s) => <li key={s}><Chip>{s}</Chip></li>)}</ul>
              </section>
            )}
            {hasLinks && (
              <section>
                <h2 className="caso__h3">Enlaces</h2>
                <ul className="caso__enlaces">
                  {project.demoUrl && <li><a href={project.demoUrl} {...external}>Ver sitio ↗{newTab}</a></li>}
                  {project.repoUrl && <li><a href={project.repoUrl} {...external}>Código ↗{newTab}</a></li>}
                </ul>
              </section>
            )}
          </aside>
        )}
      </div>

      {gallery.length > 0 && <div className="caso__ancho"><Gallery items={gallery} titleId={galleryId} /></div>}

      <div className="caso__ancho">
        <ProjectNav prev={near.prev} next={near.next} />
        {site && <ContactStrip title={site.projectCtaTitle} text={site.projectCtaText} label={site.projectCtaLabel} />}
      </div>
    </article>
  )
}
