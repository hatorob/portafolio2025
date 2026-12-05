import { useProfiles } from '../../hooks/profiles/useProfiles'
import { useSiteContent } from '../../hooks/site/useSiteContent'
import './Footer.scss'

/** Pie con el logotipo de la marca; el texto lo edita el administrador y el año y la ubicación salen del perfil. */
export function Footer() {
  const { data: site } = useSiteContent()
  const { data: profiles } = useProfiles()
  const location = profiles?.[0]?.location

  return (
    <footer className="pie">
      <div className="pie__contenido">
        <span className="pie__marca">
          <img src="/marca.png" alt="Alejandro Toro" width={561} height={74} loading="lazy" />
          {site?.footerText && <span> · {site.footerText}</span>}
        </span>
        <span>© {new Date().getFullYear()}{location ? ` · ${location}` : ''}</span>
      </div>
    </footer>
  )
}
