import { useState } from 'react'
import type { SiteSection } from '../../../core/domain/entities'
import type { Hop } from '../../lib/home'
import { Section, SectionHeader, StatusBlock } from '../ui'
import { Reveal } from './Reveal'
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

  if (status === 'ready' && hops.length === 0) return null

  return (
    <Section id="experiencia" etiqueta="titulo-experiencia">
      <SectionHeader id="titulo-experiencia" kicker={section.kicker} titulo={section.title} subtitulo={section.subtitle} />
      {status !== 'ready' ? (
        <StatusBlock estado={status === 'loading' ? 'cargando' : 'error'} alReintentar={onRetry} />
      ) : (
        <Reveal>
          <ol className="ruta">
            {hops.map(({ experience: e, number, period }) => {
              const isOpen = open.has(e.id)
              return (
                <li key={e.id} className="ruta__salto">
                  <span className={`ruta__punto ${e.current ? 'ruta__punto--actual' : ''}`} aria-hidden="true" />
                  <button type="button" className="ruta__boton" aria-expanded={isOpen} aria-controls={`salto-${e.id}`} onClick={() => toggle(e.id)}>
                    <span className="ruta__numero">{number}</span>
                    <span className="ruta__cargo">
                      <span className="ruta__rol">{e.role}</span>
                      <span className="ruta__empresa">{e.company}{e.area ? ` · ${e.area}` : ''}</span>
                    </span>
                    <span className={`ruta__fechas ${e.current ? 'ruta__fechas--actual' : ''}`}>{period}</span>
                  </button>
                  {isOpen && (
                    <div id={`salto-${e.id}`} className="ruta__detalle">
                      {e.companyDescription && <p className="ruta__descripcion">{e.companyDescription}</p>}
                      {e.responsibilities.length > 0 && (
                        <ul className="ruta__lista">{e.responsibilities.map((r) => <li key={r}>{r}</li>)}</ul>
                      )}
                      {e.skills.length > 0 && (
                        <ul className="ruta__etiquetas">{e.skills.map((s) => <li key={s}>{s}</li>)}</ul>
                      )}
                    </div>
                  )}
                </li>
              )
            })}
          </ol>
        </Reveal>
      )}
    </Section>
  )
}
