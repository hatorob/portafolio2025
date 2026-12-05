import { Pill } from '../../components/ui'
import './admin.scss'

export interface RowState { texto: string; tono?: 'neutro' | 'senal' | 'aviso' }

/** Fila de una lista del panel: título, datos secundarios, estados visibles (publicado, borrador, destacado) y un botón real para editar. */
export function EntityRow({ titulo, meta, estados = [], alEditar }: { titulo: string; meta?: string; estados?: RowState[]; alEditar: () => void }) {
  return (
    <li className="admin-fila">
      <div className="admin-fila__texto">
        <span className="admin-fila__titulo">{titulo}</span>
        {meta && <span className="admin-fila__meta">{meta}</span>}
      </div>
      <div className="admin-fila__estados">{estados.map((e) => <Pill key={e.texto} tono={e.tono}>{e.texto}</Pill>)}</div>
      <button type="button" className="admin-fila__editar" onClick={alEditar} aria-label={`Editar ${titulo}`}>Editar</button>
    </li>
  )
}
