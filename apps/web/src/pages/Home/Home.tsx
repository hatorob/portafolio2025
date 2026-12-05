import { useEffect, useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import type { UseQueryResult } from '@tanstack/react-query'
import { BlogSection } from '../../components/home/BlogSection'
import { ContactSection } from '../../components/home/ContactSection'
import { ExperienceSection } from '../../components/home/ExperienceSection'
import { Hero } from '../../components/home/Hero'
import { ProjectsSection } from '../../components/home/ProjectsSection'
import { SkillsSection } from '../../components/home/SkillsSection'
import { Stats } from '../../components/home/Stats'
import { Section, StatusBlock } from '../../components/ui'
import { useBlogs } from '../../hooks/blogs/useBlogs'
import { useExperiences } from '../../hooks/experiences/useExperiences'
import { useProfiles } from '../../hooks/profiles/useProfiles'
import { useSiteContent } from '../../hooks/site/useSiteContent'
import { useSkillGroups } from '../../hooks/skillGroups/useSkillGroups'
import { usePageHead } from '../../hooks/site/usePageHead'
import { useStorageUrl } from '../../hooks/storage/useStorageUrl'
import { hopsOf, terminalLines } from '../../lib/home'

const statusOf = (q: UseQueryResult<unknown>) => (q.isLoading ? 'loading' : q.isError ? 'error' : 'ready') as 'loading' | 'error' | 'ready'

/** Con un ancla en la URL (/#proyectos) baja a esa sección cuando ya está en pantalla: el contenido llega de la API. */
function useScrollToHash(ready: boolean) {
  const { hash } = useLocation()
  useEffect(() => {
    if (!ready || !hash) return
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' })
  }, [ready, hash])
}

export const Home = () => {
  const site = useSiteContent()
  usePageHead()
  const { data: profiles } = useProfiles()
  const me = profiles?.[0]
  const photoUrl = useStorageUrl(me?.photo)
  const cvUrl = useStorageUrl(me?.cv)

  // Por inicio y no por fin: un trabajo actual no tiene fecha de fin y la base manda los nulos al final.
  const experiences = useExperiences({ orderBy: { field: 'dateInit', direction: 'desc' } })
  const groups = useSkillGroups()
  const blogs = useBlogs({ filter: { published: true }, limit: 2, orderBy: { field: 'publishedAt', direction: 'desc' } })

  const hops = useMemo(() => hopsOf(experiences.data ?? []), [experiences.data])
  const terminal = useMemo(() => terminalLines(hops), [hops])

  useScrollToHash(!!site.data)

  if (!site.data) {
    return (
      <Section etiqueta="cargando-sitio">
        <h1 id="cargando-sitio" className="visually-hidden">Portafolio</h1>
        <StatusBlock estado={site.isError ? 'error' : 'cargando'} alReintentar={() => site.refetch()} />
      </Section>
    )
  }

  const { sections } = site.data
  return (
    <>
      <Hero site={site.data} profile={me} photoUrl={photoUrl} cvUrl={cvUrl} terminal={terminal} />
      <Stats stats={site.data.stats} />
      {sections.experience.visible && <ExperienceSection section={sections.experience} hops={hops} status={statusOf(experiences)} onRetry={() => experiences.refetch()} />}
      {sections.projects.visible && <ProjectsSection section={sections.projects} />}
      {sections.skills.visible && <SkillsSection section={sections.skills} groups={groups.data ?? []} status={statusOf(groups)} onRetry={() => groups.refetch()} />}
      {sections.blog.visible && <BlogSection section={sections.blog} blogs={blogs.data ?? []} status={statusOf(blogs)} onRetry={() => blogs.refetch()} />}
      {sections.contact.visible && <ContactSection section={sections.contact} profile={me} />}
    </>
  )
}
