import { useMemo, useState } from 'react'
import { BlogEntry } from '../../components/home/BlogEntry'
import { Field, Input, Section, SectionHeader, Select, StatusBlock } from '../../components/ui'
import { useBlogs } from '../../hooks/blogs/useBlogs'
import { usePageHead } from '../../hooks/site/usePageHead'
import { useSiteContent } from '../../hooks/site/useSiteContent'
import '../listado.scss'

// shortcut: se piden hasta 100 entradas publicadas (el máximo de la API) y se filtra en el navegador; paginar si un día hay más.
const ALL = { filter: { published: true }, limit: 100, orderBy: { field: 'publishedAt', direction: 'desc' } } as const

export const Blogs = () => {
  const { data: site } = useSiteContent()
  usePageHead({ title: site?.sections.blog.title ?? 'Blog' })
  const { data, isLoading, isError, refetch } = useBlogs(ALL)
  const [search, setSearch] = useState('')
  const [skill, setSkill] = useState('')

  const skills = useMemo(() => [...new Set((data ?? []).flatMap((b) => b.skills))].sort((a, b) => a.localeCompare(b)), [data])
  const blogs = (data ?? []).filter((b) => (!skill || b.skills.includes(skill)) && (!search.trim() || b.title.toLowerCase().includes(search.trim().toLowerCase())))

  return (
    <Section etiqueta="titulo-blogs">
      <SectionHeader id="titulo-blogs" nivel={1} kicker={site?.sections.blog.kicker} titulo={site?.sections.blog.title ?? 'Blog'} subtitulo={site?.sections.blog.subtitle} />
      <div className="listado__filtros">
        <Field etiqueta="Buscar por título"><Input type="search" value={search} onChange={(e) => setSearch(e.target.value)} /></Field>
        <Field etiqueta="Tecnología">
          <Select value={skill} onChange={(e) => setSkill(e.target.value)}>
            <option value="">Todas</option>
            {skills.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        </Field>
      </div>
      {isLoading ? <StatusBlock estado="cargando" />
        : isError ? <StatusBlock estado="error" alReintentar={() => refetch()} />
        : blogs.length === 0 ? <StatusBlock estado="vacio" mensaje="No hay artículos que coincidan." />
        : <ul className="listado__entradas">{blogs.map((b) => <li key={b.id}><BlogEntry blog={b} /></li>)}</ul>}
    </Section>
  )
}
