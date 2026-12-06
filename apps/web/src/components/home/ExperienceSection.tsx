import type { CSSProperties } from 'react'
import { useEffect, useRef, useState } from 'react'
import type { SiteSection } from '../../../core/domain/entities'
import type { Hop } from '../../lib/home'
import { Section, SectionHeader, StatusBlock } from '../ui'
import { useTypewriter } from '../../hooks/useTypewriter'
import './ExperienceSection.scss'

interface Props {
  section: SiteSection
  hops: Hop[]
  status: 'loading' | 'error' | 'ready'
  onRetry: () => void
}

/** La carrera como la ruta de un paquete: cada experiencia es un salto que se abre para ver qué se hizo. El trabajo actual empieza abierto. */
export function ExperienceSection({ section, hops, status, onRetry }: Props) {
  const [open, setOpen] = useState<Set<string>>(() => new Set(hops.filter((h) => h.experience.current).map((h) => h.experience.id)))

  // Con las experiencias que llegan después de montar (la consulta tarda), el actual se abre una sola vez.
  const [seeded, setSeeded] = useState(open.size > 0)
  if (!seeded && hops.length > 0) {
    setSeeded(true)
    setOpen(new Set(hops.filter((h) => h.experience.current).map((h) => h.experience.id)))
  }

  const toggle = (id: string) => setOpen((prev) => { const next = new Set(prev); if (!next.delete(id)) next.add(id); return next })

  // Entrada animada: la clase de estado inicial solo se aplica cuando el observer está listo; si falla, todo se ve final.
  const raiz = useRef<HTMLDivElement>(null)
  const [armado, setArmado] = useState(false)
  const [visto, setVisto] = useState(false)
  const hayRuta = status === 'ready' && hops.length > 0
  useEffect(() => {
    const node = raiz.current
    if (!hayRuta || visto || !node || typeof IntersectionObserver === 'undefined') return
    // Con la parte alta de la sección en el 80 % superior de la pantalla (no un umbral de área: una ruta alta nunca llegaría).
    const observer = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setVisto(true); observer.disconnect() } }, { rootMargin: '0px 0px -20% 0px' })
    observer.observe(node)
    setArmado(true)
    return () => observer.disconnect()
  }, [hayRuta, visto])

  const kicker = section.kicker ?? ''
  const typed = useTypewriter([kicker], { maxMs: 800, onceKey: 'experiencia-kicker', enabled: armado && visto })

  if (status === 'ready' && hops.length === 0) return null

  return (
    <Section id="experiencia" etiqueta="titulo-experiencia">
      <div ref={raiz}>
      <SectionHeader id="titulo-experiencia" kicker={kicker && (
        <>
          <span className="visually-hidden">{kicker}</span>
          <span className="ruta__kicker" aria-hidden="true"><span>{kicker}</span><span>{typed.texts[0]}</span></span>
        </>
      )} titulo={section.title} subtitulo={section.subtitle} />
      {status !== 'ready' ? (
        <StatusBlock estado={status === 'loading' ? 'cargando' : 'error'} alReintentar={onRetry} />
      ) : (
        <ol className={`ruta${armado ? (visto ? ' ruta--visible' : ' ruta--oculta') : ''}`} style={{ '--paso': `${Math.min(70, Math.floor(700 / hops.length))}ms` } as CSSProperties}>
            {hops.map(({ experience: e, number, period }, i) => {
              const isOpen = open.has(e.id)
              return (
                <li key={e.id} className="ruta__salto" style={{ '--i': i } as CSSProperties}>
                  <span className={`ruta__punto ${e.current ? 'ruta__punto--actual' : ''}`} aria-hidden="true" />
                  <button type="button" className="ruta__boton" aria-expanded={isOpen} aria-controls={`salto-${e.id}`} onClick={() => toggle(e.id)}>
                    <span className="ruta__numero">{number}</span>
                    <span className="ruta__cargo">
                      <span className="ruta__rol">{e.role}</span>
                      <span className="ruta__empresa">{e.company}{e.area ? ` · ${e.area}` : ''}</span>
                    </span>
                    <span className={`ruta__fechas ${e.current ? 'ruta__fechas--actual' : ''}`}>{period}</span>
                  </button>
                  {/* Siempre montado para poder animar el alto (0fr → 1fr); cerrado, inert lo saca del foco y de los lectores. */}
                  <div id={`salto-${e.id}`} className={`ruta__detalle${isOpen ? ' ruta__detalle--abierto' : ''}`} {...(isOpen ? {} : ({ inert: '' } as Record<string, string>))}>
                    <div className="ruta__interior">
                      <div className="ruta__caja">
                        {e.companyDescription && <p className="ruta__descripcion">{e.companyDescription}</p>}
                        {e.responsibilities.length > 0 && (
                          <ul className="ruta__lista">{e.responsibilities.map((r) => <li key={r}>{r}</li>)}</ul>
                        )}
                        {e.skills.length > 0 && (
                          <ul className="ruta__etiquetas">{e.skills.map((s) => <li key={s}>{s}</li>)}</ul>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              )
            })}
        </ol>
      )}
      </div>
    </Section>
  )
}
