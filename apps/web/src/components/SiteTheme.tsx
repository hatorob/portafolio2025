import { useEffect } from 'react'
import { useSiteContent } from '../hooks/site/useSiteContent'
import { applyAccent } from '../lib/theme'

/** Aplica el acento que eligió el administrador. No pinta nada. */
export function SiteTheme() {
  const { data: site } = useSiteContent()
  useEffect(() => {
    if (site) applyAccent(site.accent)
  }, [site])
  return null
}
