import { cloneElement, useId } from 'react'
import type { InputHTMLAttributes, ReactElement, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import './Field.scss'

type ControlProps = { id?: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean; required?: boolean }

/** Etiqueta + control + ayuda + error, asociados por id/aria-describedby. El control es un Input, Textarea o Select. */
export function Field({ etiqueta, ayuda, error, requerido, children }: {
  etiqueta: string; ayuda?: string; error?: string; requerido?: boolean; children: ReactElement<ControlProps>
}) {
  const id = useId()
  const ids = [ayuda && `${id}-ayuda`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
  return (
    <div className="ui-campo">
      <label htmlFor={id} className="ui-campo__etiqueta">
        {etiqueta}{requerido && <span aria-hidden="true"> *</span>}
      </label>
      {cloneElement(children, { id, 'aria-describedby': ids, 'aria-invalid': error ? true : undefined, required: requerido })}
      {ayuda && <p id={`${id}-ayuda`} className="ui-campo__ayuda">{ayuda}</p>}
      {error && <p id={`${id}-error`} className="ui-campo__error" role="alert">{error}</p>}
    </div>
  )
}

export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className="ui-control" />
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea rows={4} {...p} className="ui-control" />
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className="ui-control" />
