import { useEffect } from 'react'
import './Toast.scss'

/** Aviso breve en una región aria-live. La región existe siempre para que los lectores de pantalla lo anuncien. */
export function Toast({ mensaje, alCerrar, duracion = 4000 }: { mensaje: string | null; alCerrar: () => void; duracion?: number }) {
  useEffect(() => {
    if (!mensaje) return
    const t = setTimeout(alCerrar, duracion)
    return () => clearTimeout(t)
  }, [mensaje, alCerrar, duracion])

  return (
    <div className="ui-toast-region" role="status" aria-live="polite">
      {mensaje && <p className="ui-toast">{mensaje}</p>}
    </div>
  )
}
