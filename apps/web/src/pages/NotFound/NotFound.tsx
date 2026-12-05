import { Link } from 'react-router-dom'
import { Section, SectionHeader } from '../../components/ui'
import { usePageHead } from '../../hooks/site/usePageHead'

/** 404: la dirección no existe, o el proyecto o artículo ya no está publicado. */
export const NotFound = ({ message = 'Esta página no existe o ya no está disponible.' }: { message?: string }) => {
  usePageHead({ title: 'Página no encontrada' })
  return (
    <Section etiqueta="titulo-404">
      <SectionHeader id="titulo-404" nivel={1} kicker="// error 404" titulo="No encontré lo que buscas" subtitulo={message} />
      {/* Un enlace de la app con el aspecto del botón del sistema (no se anida un botón dentro de un enlace). */}
      <Link to="/" className="ui-boton ui-boton--secundario">Volver al inicio</Link>
    </Section>
  )
}
