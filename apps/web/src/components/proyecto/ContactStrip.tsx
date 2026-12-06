import { Link } from 'react-router-dom'
import { SECTION_ANCHORS } from '../../lib/home'

/** Franja de cierre del detalle: invita a la sección de contacto de la Home. Los textos los edita el administrador (Sitio). */
export function ContactStrip({ title, text, label }: { title: string; text: string; label: string }) {
  return (
    <aside className="franja" aria-labelledby="franja-titulo">
      <div>
        <h2 id="franja-titulo" className="franja__titulo">{title}</h2>
        {text && <p className="franja__texto">{text}</p>}
      </div>
      <Link to={{ pathname: '/', hash: SECTION_ANCHORS.contact }} className="ui-boton ui-boton--primario">{label}</Link>
    </aside>
  )
}
