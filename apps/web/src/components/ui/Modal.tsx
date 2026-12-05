import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'
import './Modal.scss'

/** Modal con `<dialog>` nativo: el navegador da el foco atrapado, Escape y el fondo inerte. */
export function Modal({ abierto, alCerrar, titulo, ancho = 'normal', children }: {
  abierto: boolean; alCerrar: () => void; titulo: string; ancho?: 'normal' | 'grande'; children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const idTitulo = useId()

  useEffect(() => {
    const dialogo = ref.current
    if (!dialogo) return
    if (abierto && !dialogo.open) dialogo.showModal()
    if (!abierto && dialogo.open) dialogo.close()
  }, [abierto])

  return (
    <dialog
      ref={ref}
      className={`ui-modal ${ancho === 'grande' ? 'ui-modal--grande' : ''}`.trim()}
      aria-labelledby={idTitulo}
      // Escape no cierra el diálogo por su cuenta: avisa a quien lo usa, que decide (p. ej. con cambios sin guardar).
      onCancel={(e) => { e.preventDefault(); alCerrar() }}
      onClick={(e) => { if (e.target === ref.current) alCerrar() }}
    >
      <h2 id={idTitulo} className="ui-modal__titulo">{titulo}</h2>
      {children}
    </dialog>
  )
}
