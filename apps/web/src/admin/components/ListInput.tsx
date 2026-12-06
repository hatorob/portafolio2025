import { Button } from '../../components/ui'
import { moveItem } from '../../lib/lista'
import './fields.scss'

interface Props {
  value: string[]
  onChange: (value: string[]) => void
  /** Cómo se llama cada línea para lectores de pantalla: «Responsabilidad». */
  nombre: string
  /** Nombre del conjunto para lectores de pantalla: «Responsabilidades». */
  grupo?: string
  id?: string
  'aria-describedby'?: string
}

/** Lista de textos editables, uno por línea, que se pueden reordenar (sin el problema de las comas dentro del texto). */
export function ListInput({ value, onChange, nombre, grupo, id, ...aria }: Props) {
  const set = (i: number, text: string) => onChange(value.map((v, j) => (j === i ? text : v)))
  const lower = nombre.toLowerCase()

  return (
    <div className="lista-editable" id={id} role="group" aria-label={grupo ?? nombre} {...aria}>
      {value.map((v, i) => (
        <div key={i} className="lista-editable__fila">
          <input className="ui-control" aria-label={`${nombre} ${i + 1}`} value={v} onChange={(e) => set(i, e.target.value)} />
          <Button variante="fantasma" disabled={i === 0} aria-label={`Subir ${lower} ${i + 1}`} onClick={() => onChange(moveItem(value, i, -1))}>↑</Button>
          <Button variante="fantasma" disabled={i === value.length - 1} aria-label={`Bajar ${lower} ${i + 1}`} onClick={() => onChange(moveItem(value, i, 1))}>↓</Button>
          <Button variante="fantasma" aria-label={`Quitar ${lower} ${i + 1}`} onClick={() => onChange(value.filter((_, j) => j !== i))}>Quitar</Button>
        </div>
      ))}
      <Button variante="secundario" onClick={() => onChange([...value, ''])}>Añadir {lower}</Button>
    </div>
  )
}
