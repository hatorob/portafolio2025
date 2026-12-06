import { useState } from 'react'
import type { Profile, SiteSection } from '../../../core/domain/entities'
import { splitHighlight } from '../../lib/home'
import { Button } from '../ui'
import './ContactSection.scss'

const external = { target: '_blank', rel: 'noopener noreferrer' } as const

/** Bloque final de contacto. «Copiar correo» avisa el resultado en una región aria-live. */
export function ContactSection({ section, profile }: { section: SiteSection; profile?: Profile }) {
  const [copy, setCopy] = useState<'idle' | 'ok' | 'error'>('idle')
  const email = profile?.email
  const [before, highlight, after] = splitHighlight(section.title, section.titleHighlight)

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(email!)
      setCopy('ok')
    } catch {
      setCopy('error')
    }
    setTimeout(() => setCopy('idle'), 2500)
  }

  return (
    <section id="contacto" aria-labelledby="titulo-contacto" className="contacto">
      <div className="contacto__caja">
        <p className="contacto__kicker"><span aria-hidden="true">● </span>{section.kicker}</p>
        <h2 id="titulo-contacto" className="contacto__titulo">
          {before}{highlight && <span className="contacto__resalte">{highlight}</span>}{after}
        </h2>
        {section.subtitle && <p className="contacto__texto">{section.subtitle}</p>}
        <div className="contacto__acciones">
          {email && (
            <>
              <span className="contacto__correo">{email}</span>
              <Button onClick={copyEmail}>{copy === 'ok' ? '¡Copiado!' : 'Copiar correo'}</Button>
            </>
          )}
          {profile?.mediaSocial?.linkedin && <Button variante="secundario" href={profile.mediaSocial.linkedin} {...external}>LinkedIn ↗</Button>}
          {profile?.mediaSocial?.github && <Button variante="secundario" href={profile.mediaSocial.github} {...external}>GitHub ↗</Button>}
        </div>
        <p className="contacto__aviso" role="status" aria-live="polite">
          {copy === 'ok' ? 'Correo copiado al portapapeles' : copy === 'error' ? 'No se pudo copiar: selecciona el correo y cópialo a mano' : ''}
        </p>
      </div>
    </section>
  )
}
