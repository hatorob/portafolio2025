import type { ButtonHTMLAttributes, AnchorHTMLAttributes, ReactNode } from 'react'
import './Button.scss'

type Variante = 'primario' | 'secundario' | 'fantasma'

type Comun = { variante?: Variante; cargando?: boolean; children: ReactNode }
type ComoBoton = Comun & ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined }
type ComoEnlace = Comun & AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }

/** Botón para lo que actúa; con `href` se pinta un enlace (lo que navega). */
export function Button(props: ComoBoton | ComoEnlace) {
  const { variante = 'primario', cargando = false, children, className, ...resto } = props
  const clase = `ui-boton ui-boton--${variante} ${className ?? ''}`.trim()
  if (resto.href !== undefined) {
    return <a {...(resto as AnchorHTMLAttributes<HTMLAnchorElement>)} className={clase}>{children}</a>
  }
  const { disabled, type = 'button', ...boton } = resto as ButtonHTMLAttributes<HTMLButtonElement>
  return (
    <button {...boton} type={type} className={clase} disabled={disabled || cargando} aria-busy={cargando || undefined}>
      {children}
    </button>
  )
}
