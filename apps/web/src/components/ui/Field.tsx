import { cloneElement, forwardRef, useId } from 'react'
import type { InputHTMLAttributes, ReactElement, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import './Field.scss'

type ControlProps = { id?: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean; required?: boolean }

/** Etiqueta + control + ayuda + error, asociados por id/aria-describedby. El control es un Input, Textarea, Select o un campo propio. */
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

// forwardRef: así react-hook-form (`register`) puede leer el valor.
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>((p, ref) => <input ref={ref} {...p} className="ui-control" />)
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>((p, ref) => <textarea ref={ref} rows={4} {...p} className="ui-control" />)
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>((p, ref) => <select ref={ref} {...p} className="ui-control" />)

/** Casilla con su texto. No lleva `Field`: la etiqueta es la propia casilla. */
export const Check = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { etiqueta: string }>(({ etiqueta, ...p }, ref) => (
  <label className="ui-check">
    <input ref={ref} type="checkbox" {...p} />
    <span>{etiqueta}</span>
  </label>
))
