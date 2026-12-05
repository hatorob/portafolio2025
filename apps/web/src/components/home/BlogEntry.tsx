import { Link } from 'react-router-dom'
import type { Blog } from '../../../core/domain/entities'
import { postDate, readingMinutes } from '../../lib/home'
import './BlogEntry.scss'

/** Una entrada de la lista de blog: fecha y minutos de lectura, título y resumen. */
export function BlogEntry({ blog: b }: { blog: Blog }) {
  return (
    <Link to={`/blogs/${b.slug}`} className="entrada">
      <span className="entrada__fecha">{postDate(b.publishedAt ?? b.createdAt)} · {readingMinutes(b.content)} min</span>
      <span className="entrada__texto">
        <span className="entrada__titulo">{b.title}</span>
        <span className="entrada__resumen">{b.shortDescription}</span>
      </span>
      <span className="entrada__flecha" aria-hidden="true">→</span>
    </Link>
  )
}
