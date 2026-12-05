import { Link, useParams } from 'react-router-dom'
import { Chip, Section, SectionHeader, StatusBlock } from '../../components/ui'
import { useBlogs } from '../../hooks/blogs/useBlogs'
import { usePageHead } from '../../hooks/site/usePageHead'
import { useStorageUrl } from '../../hooks/storage/useStorageUrl'
import { postDate, readingMinutes } from '../../lib/home'
import { NotFound } from '../NotFound/NotFound'
import './Blog.scss'

export const Blog = () => {
  const { slug } = useParams()
  const { data, isLoading, isError, refetch } = useBlogs({ filter: { slug, published: true } })
  const blog = data?.[0]
  const cover = useStorageUrl(blog?.coverImageKey)
  usePageHead(blog ? { title: blog.title, description: blog.shortDescription } : undefined)

  if (isLoading) return <Section etiqueta="titulo-articulo"><h1 id="titulo-articulo" className="visually-hidden">Artículo</h1><StatusBlock estado="cargando" /></Section>
  if (isError) return <Section etiqueta="titulo-articulo"><h1 id="titulo-articulo" className="visually-hidden">Artículo</h1><StatusBlock estado="error" alReintentar={() => refetch()} /></Section>
  if (!blog) return <NotFound message="Este artículo no existe o todavía no está publicado." />

  return (
    <Section etiqueta="titulo-articulo">
      <article className="articulo">
        <Link to="/blogs" className="articulo__volver">← Todos los artículos</Link>
        <SectionHeader id="titulo-articulo" nivel={1} kicker={`${postDate(blog.publishedAt ?? blog.createdAt)} · ${readingMinutes(blog.content)} min de lectura`} titulo={blog.title} subtitulo={blog.shortDescription} />
        {cover && <img className="articulo__portada" src={cover} alt="" width={1200} height={500} />}
        <div className="articulo__texto">
          {blog.content.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}
        </div>
        {blog.skills.length > 0 && (
          <ul className="articulo__etiquetas" aria-label="Tecnologías relacionadas">{blog.skills.map((s) => <li key={s}><Chip>{s}</Chip></li>)}</ul>
        )}
      </article>
    </Section>
  )
}
