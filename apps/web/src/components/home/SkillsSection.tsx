import type { SiteSection, SkillGroup } from '../../../core/domain/entities'
import { Section, SectionHeader, StatusBlock } from '../ui'
import { Reveal } from './Reveal'
import './SkillsSection.scss'

interface Props {
  section: SiteSection
  groups: SkillGroup[]
  status: 'loading' | 'error' | 'ready'
  onRetry: () => void
}

/** Grupos de habilidades que arma el administrador. Un grupo sin elementos no se muestra. */
export function SkillsSection({ section, groups, status, onRetry }: Props) {
  const visible = groups.filter((g) => g.items.length > 0)
  if (status === 'ready' && visible.length === 0) return null

  return (
    <Section id="habilidades" etiqueta="titulo-habilidades">
      <SectionHeader id="titulo-habilidades" kicker={section.kicker} titulo={section.title} subtitulo={section.subtitle} />
      {status !== 'ready' ? (
        <StatusBlock estado={status === 'loading' ? 'cargando' : 'error'} alReintentar={onRetry} />
      ) : (
        <Reveal>
          <div className="habilidades">
            {visible.map((g) => (
              <div key={g.id} className="habilidades__grupo">
                <h3 className="habilidades__nombre">{g.name}</h3>
                <ul className="habilidades__items">{g.items.map((i) => <li key={i}>{i}</li>)}</ul>
              </div>
            ))}
          </div>
        </Reveal>
      )}
    </Section>
  )
}
