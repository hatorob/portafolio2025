import { Link } from 'react-router-dom'
import type { Blog, SiteSection } from '../../../core/domain/entities'
import { Section, SectionHeader, StatusBlock } from '../ui'
import { BlogEntry } from './BlogEntry'
import { Reveal } from './Reveal'
import './BlogSection.scss'

interface Props {
  section: SiteSection
  blogs: Blog[]
  status: 'loading' | 'error' | 'ready'
  onRetry: () => void
}

/** Las últimas entradas publicadas, en lista. Sin entradas la sección no aparece. */
export function BlogSection({ section, blogs, status, onRetry }: Props) {
  if (status === 'ready' && blogs.length === 0) return null

  return (
    <Section id="blog" etiqueta="titulo-blog">
      <div className="blog__cabecera">
        <SectionHeader id="titulo-blog" kicker={section.kicker} titulo={section.title} subtitulo={section.subtitle} />
        <Link to="/blogs" className="blog__todos">Ver todos los artículos →</Link>
      </div>
      {status !== 'ready' ? (
        <StatusBlock estado={status === 'loading' ? 'cargando' : 'error'} alReintentar={onRetry} />
      ) : (
        <Reveal>
          <ul className="blog__lista">
            {blogs.map((b) => <li key={b.id}><BlogEntry blog={b} /></li>)}
          </ul>
        </Reveal>
      )}
    </Section>
  )
}
