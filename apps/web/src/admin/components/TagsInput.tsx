import { useId, useState } from 'react'
import './fields.scss'

interface Props {
  value: string[]
  onChange: (value: string[]) => void
  /** Sugerencias (p. ej. las tecnologías ya usadas); se pueden escribir otras. */
  sugerencias?: string[]
  id?: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean
}

/** Lista de etiquetas: se escribe y se pulsa Intro o coma; cada una se quita con su botón. Sin repetidos. */
export function TagsInput({ value, onChange, sugerencias = [], id, ...aria }: Props) {
  const [text, setText] = useState('')
  const listId = useId()

  const add = (raw: string) => {
    const tag = raw.trim()
    if (tag && !value.some((v) => v.toLowerCase() === tag.toLowerCase())) onChange([...value, tag])
    setText('')
  }

  return (
    <div className="etiquetas">
      {value.length > 0 && (
        <ul className="etiquetas__lista">
          {value.map((v) => (
            <li key={v}>
              {v}
              <button type="button" aria-label={`Quitar ${v}`} onClick={() => onChange(value.filter((x) => x !== v))}>×</button>
            </li>
          ))}
        </ul>
      )}
      <input
        id={id}
        {...aria}
        className="ui-control"
        value={text}
        list={sugerencias.length ? listId : undefined}
        placeholder="Escribe y pulsa Intro"
        onChange={(e) => (e.target.value.endsWith(',') ? add(e.target.value.slice(0, -1)) : setText(e.target.value))}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { e.preventDefault(); add(text) }
          if (e.key === 'Backspace' && !text && value.length) onChange(value.slice(0, -1))
        }}
        // Al salir del campo no se pierde lo escrito.
        onBlur={() => add(text)}
      />
      {sugerencias.length > 0 && <datalist id={listId}>{sugerencias.map((s) => <option key={s} value={s} />)}</datalist>}
    </div>
  )
}
