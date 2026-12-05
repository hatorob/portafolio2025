import { useMemo, useState } from 'react'
import { ProjectCard } from '../../components/home/ProjectsSection'
import { Field, Input, Section, SectionHeader, Select, StatusBlock } from '../../components/ui'
import { useProjects } from '../../hooks/projects/useProjects'
import { usePageHead } from '../../hooks/site/usePageHead'
import { useSiteContent } from '../../hooks/site/useSiteContent'
import '../listado.scss'

// shortcut: se piden hasta 100 proyectos publicados (el máximo de la API) y se filtra en el navegador; paginar si un día hay más.
const ALL = { filter: { published: true }, limit: 100, orderBy: { field: 'priority', direction: 'asc' } } as const

export const Projects = () => {
  const { data: site } = useSiteContent()
  usePageHead({ title: site?.sections.projects.title ?? 'Proyectos' })
  const { data, isLoading, isError, refetch } = useProjects(ALL)
  const [search, setSearch] = useState('')
  const [skill, setSkill] = useState('')
  const [type, setType] = useState('')

  const skills = useMemo(() => [...new Set((data ?? []).flatMap((p) => p.skills))].sort((a, b) => a.localeCompare(b)), [data])
  const projects = (data ?? [])
    .filter((p) => (!type || p.type === type) && (!skill || p.skills.includes(skill)) && (!search.trim() || p.title.toLowerCase().includes(search.trim().toLowerCase())))
    .sort((a, b) => Number(b.featured) - Number(a.featured))

  return (
    <Section etiqueta="titulo-proyectos">
      <SectionHeader id="titulo-proyectos" nivel={1} kicker={site?.sections.projects.kicker} titulo={site?.sections.projects.title ?? 'Proyectos'} subtitulo={site?.sections.projects.subtitle} />
      <div className="listado__filtros">
        <Field etiqueta="Buscar por título"><Input type="search" value={search} onChange={(e) => setSearch(e.target.value)} /></Field>
        <Field etiqueta="Tipo">
          <Select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">Todos</option>
            <option value="PROFESSIONAL">Profesionales</option>
            <option value="ACADEMIC">Académicos</option>
          </Select>
        </Field>
        <Field etiqueta="Tecnología">
          <Select value={skill} onChange={(e) => setSkill(e.target.value)}>
            <option value="">Todas</option>
            {skills.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        </Field>
      </div>
      {isLoading ? <StatusBlock estado="cargando" />
        : isError ? <StatusBlock estado="error" alReintentar={() => refetch()} />
        : projects.length === 0 ? <StatusBlock estado="vacio" mensaje="No hay proyectos que coincidan." />
        : <div className="listado__proyectos">{projects.map((p) => <ProjectCard key={p.id} project={p} />)}</div>}
    </Section>
  )
}
