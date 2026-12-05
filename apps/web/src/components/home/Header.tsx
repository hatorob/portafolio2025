import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSiteContent } from '../../hooks/site/useSiteContent'
import type { SiteSectionKey } from '../../../core/domain/entities'
import { SECTION_ANCHORS } from '../../lib/home'
import './Header.scss'

const NAV: SiteSectionKey[] = ['experience', 'projects', 'skills', 'blog']

/** Cabecera fija con la marca, la navegación (las secciones ocultas desde el panel no aparecen) y el botón de contacto. */
export function Header() {
  const { data: site } = useSiteContent()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  const items = site ? NAV.filter((k) => site.sections[k].visible) : []
  const contact = site?.sections.contact
  const close = () => setOpen(false)

  return (
    <header className="cabecera">
      <div className="cabecera__barra">
        <Link to={{ pathname: '/', hash: 'inicio' }} className="cabecera__marca" aria-label="Inicio" onClick={close}>
          <img src="/LOGO.svg" alt="" width={51} height={33} />
        </Link>
        <button
          type="button"
          className="cabecera__menu"
          aria-expanded={open}
          aria-controls="navegacion-principal"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? 'Cerrar' : 'Menú'}
        </button>
        <nav id="navegacion-principal" aria-label="Principal" className={`cabecera__nav ${open ? 'cabecera__nav--abierta' : ''}`}>
          {items.map((k) => (
            <Link key={k} to={{ pathname: '/', hash: SECTION_ANCHORS[k] }} className="cabecera__enlace" onClick={close}>
              {site!.sections[k].navLabel}
            </Link>
          ))}
          {contact?.visible && (
            <Link to={{ pathname: '/', hash: SECTION_ANCHORS.contact }} className="cabecera__cta" onClick={close}>
              {contact.navLabel}
            </Link>
          )}
        </nav>
      </div>
    </header>
  )
}
