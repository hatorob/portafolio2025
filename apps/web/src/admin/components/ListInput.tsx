import { Button } from '../../components/ui'
import './fields.scss'

interface Props {
  value: string[]
  onChange: (value: string[]) => void
  /** Cómo se llama cada línea para lectores de pantalla: «Responsabilidad». */
  nombre: string
  id?: string
  'aria-describedby'?: string
}

/** Lista de textos editables, uno por línea (sin el problema de las comas dentro del texto). */
export function ListInput({ value, onChange, nombre, id, ...aria }: Props) {
  const set = (i: number, text: string) => onChange(value.map((v, j) => (j === i ? text : v)))

  return (
    <div className="lista-editable" id={id} {...aria}>
      {value.map((v, i) => (
        <div key={i} className="lista-editable__fila">
          <input className="ui-control" aria-label={`${nombre} ${i + 1}`} value={v} onChange={(e) => set(i, e.target.value)} />
          <Button variante="fantasma" aria-label={`Quitar ${nombre.toLowerCase()} ${i + 1}`} onClick={() => onChange(value.filter((_, j) => j !== i))}>Quitar</Button>
        </div>
      ))}
      <Button variante="secundario" onClick={() => onChange([...value, ''])}>Añadir {nombre.toLowerCase()}</Button>
    </div>
  )
}
