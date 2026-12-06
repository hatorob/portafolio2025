import type { FormEventHandler, ReactNode } from 'react'
import { Button, Modal } from '../../components/ui'
import { FormError } from './FormError'
import './admin.scss'

interface Props {
  abierto: boolean
  titulo: string
  alCerrar: () => void
  alEnviar: FormEventHandler<HTMLFormElement>
  /** Hay cambios sin guardar: al cerrar se pide confirmación. */
  sucio: boolean
  guardando: boolean
  error: unknown
  /** Solo al editar: muestra «Eliminar» (con confirmación). */
  alEliminar?: () => void
  eliminando?: boolean
  /** Qué se elimina, para el texto de confirmación: «el proyecto "X"». */
  queEliminar?: string
  children: ReactNode
}

/** Diálogo de formulario del panel: guardar, cancelar (con aviso si hay cambios) y eliminar (con confirmación). */
export function FormDialog({ abierto, titulo, alCerrar, alEnviar, sucio, guardando, error, alEliminar, eliminando, queEliminar, children }: Props) {
  const cerrar = () => {
    if (sucio && !window.confirm('Hay cambios sin guardar. ¿Descartarlos?')) return
    alCerrar()
  }
  const eliminar = () => {
    if (window.confirm(`¿Eliminar ${queEliminar ?? 'este elemento'}? No se puede deshacer.`)) alEliminar?.()
  }

  return (
    <Modal abierto={abierto} alCerrar={cerrar} titulo={titulo} ancho="grande">
      <form onSubmit={alEnviar} className="admin-form">
        <div className="admin-form__campos">{children}</div>
        <FormError error={error} />
        <div className="admin-form__pie">
          <Button type="submit" cargando={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</Button>
          <Button variante="secundario" onClick={cerrar}>Cancelar</Button>
          {alEliminar && <Button variante="fantasma" className="admin-form__eliminar" onClick={eliminar} cargando={eliminando}>{eliminando ? 'Eliminando…' : 'Eliminar'}</Button>}
        </div>
      </form>
    </Modal>
  )
}
