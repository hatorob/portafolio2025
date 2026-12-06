import type { Profile, SiteContent } from '../../../core/domain/entities'
import type { TerminalLine } from '../../lib/home'
import { useTypewriter } from '../../hooks/useTypewriter'
import { Button, Pill } from '../ui'
import './Hero.scss'

interface Props {
  site: SiteContent
  profile?: Profile
  photoUrl: string
  cvUrl: string
  terminal: TerminalLine[]
}

const external = { target: '_blank', rel: 'noopener noreferrer' } as const

/** Portada: disponibilidad, nombre, titular, texto, botones, enlaces, foto y tarjeta de terminal. Todo sale del sitio y del perfil. */
export function Hero({ site, profile, photoUrl, cvUrl, terminal }: Props) {
  const social = profile?.mediaSocial
  // La foto con prioridad alta: es lo más grande de la primera pantalla. React 18 no conoce fetchPriority, pasa el atributo en minúsculas.
  const priority = { fetchpriority: 'high' } as Record<string, string>

  // Línea 0: el comando; después, una por salto. Se escribe una sola vez por carga de página.
  const lines = [site.terminalCommand, ...terminal.map((l) => l.text)]
  const typed = useTypewriter(lines, { onceKey: 'hero-terminal' })
  const rows = (texts: string[], cursor: number, complete: boolean) => (
    <>
      <div className="portada__comando">{texts[0]}{cursor === 0 && <span className="portada__cursor" />}</div>
      {terminal.map((l, i) => (
        <div key={l.number} className={i + 1 > cursor ? 'portada__fila--oculta' : undefined}>
          <span className={l.last ? 'portada__numero portada__numero--actual' : 'portada__numero'}>{l.number}</span> {texts[i + 1]}
          {cursor === i + 1 && <span className="portada__cursor" />}
          {l.last && complete && <span className="portada__ok"> ✓</span>}
        </div>
      ))}
    </>
  )

  return (
    <section id="inicio" className="portada" aria-label="Presentación">
      <svg className="portada__malla" aria-hidden="true" viewBox="0 0 1440 640" preserveAspectRatio="xMidYMid slice">
        <g className="portada__linea">
          <line x1="760" y1="90" x2="980" y2="170" /><line x1="980" y1="170" x2="1180" y2="110" /><line x1="980" y1="170" x2="1060" y2="380" /><line x1="1180" y1="110" x2="1320" y2="260" /><line x1="1060" y1="380" x2="1320" y2="260" /><line x1="1060" y1="380" x2="860" y2="470" /><line x1="860" y1="470" x2="760" y2="90" /><line x1="1320" y1="260" x2="1380" y2="520" /><line x1="1060" y1="380" x2="1240" y2="560" /><line x1="120" y1="560" x2="380" y2="600" /><line x1="380" y1="600" x2="620" y2="540" />
        </g>
        <g className="portada__ruta"><line x1="760" y1="90" x2="980" y2="170" /><line x1="980" y1="170" x2="1060" y2="380" /><line x1="1060" y1="380" x2="1320" y2="260" /></g>
        <g className="portada__nodo"><circle cx="1180" cy="110" r="4" /><circle cx="860" cy="470" r="4" /><circle cx="1380" cy="520" r="4" /><circle cx="1240" cy="560" r="4" /><circle cx="120" cy="560" r="3" /><circle cx="380" cy="600" r="3" /><circle cx="620" cy="540" r="3" /></g>
        <g className="portada__nodo portada__nodo--ruta"><circle cx="760" cy="90" r="5" /><circle cx="980" cy="170" r="5" /><circle cx="1060" cy="380" r="6" /><circle cx="1320" cy="260" r="5" /></g>
      </svg>

      <div className="portada__contenido">
        <div className="portada__texto">
          <div className="portada__estado">
            {site.heroAvailable && <Pill tono="senal"><span className="portada__punto" aria-hidden="true" />{site.heroAvailabilityLabel}</Pill>}
            {profile?.location && <span className="portada__lugar">{profile.location}</span>}
          </div>
          <p className="portada__kicker">{site.heroKicker}</p>
          <h1 className="portada__nombre">{profile?.fullName ?? site.seoTitle}</h1>
          <p className="portada__titular">
            {site.heroHeadline}
            {site.heroHeadlineHighlight && <> <span className="portada__resalte">{site.heroHeadlineHighlight}</span></>}
          </p>
          <p className="portada__intro">{site.heroIntro}</p>
          <div className="portada__botones">
            <Button href="#proyectos">{site.heroPrimaryCtaLabel}</Button>
            {cvUrl && <Button variante="secundario" href={cvUrl} {...external}>{site.heroSecondaryCtaLabel}</Button>}
          </div>
          <div className="portada__enlaces">
            {social?.github && <a href={social.github} {...external}>GitHub ↗</a>}
            {social?.linkedin && <a href={social.linkedin} {...external}>LinkedIn ↗</a>}
            {profile?.email && <a href={`mailto:${profile.email}`}>{profile.email}</a>}
          </div>
        </div>

        <div className="portada__foto">
          <div className="portada__marco">
            {photoUrl
              ? <img src={photoUrl} alt={profile?.fullName ?? ''} width={420} height={525} {...priority} />
              : <svg aria-hidden="true" viewBox="0 0 200 220"><circle cx="100" cy="78" r="44" /><path d="M20 220 C24 150 60 128 100 128 C140 128 176 150 180 220 Z" /></svg>}
          </div>
          {terminal.length > 0 && (
            <div className="portada__terminal">
              {/* Para lectores de pantalla: el texto completo desde el primer render. La capa animada es solo decoración. */}
              <div className="visually-hidden">
                <p>{site.terminalCommand}</p>
                {terminal.map((l) => <p key={l.number}>{l.number} {l.text}{l.last ? ' ✓' : ''}</p>)}
              </div>
              <div className="portada__pantalla" aria-hidden="true">
                {/* Copia invisible con el texto final: reserva el tamaño para que escribir no mueva el diseño. */}
                <div className="portada__reserva">{rows(lines, -1, true)}</div>
                <div>{rows(typed.texts, typed.active, typed.done)}</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
