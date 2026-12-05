import { Button } from './Button'
import './StatusBlock.scss'

/** Estado de una carga: cargando, vacío o error (con "Reintentar" si se pasa `alReintentar`). */
export function StatusBlock({ estado, mensaje, alReintentar }: {
  estado: 'cargando' | 'vacio' | 'error'; mensaje?: string; alReintentar?: () => void
}) {
  const texto = mensaje ?? { cargando: 'Cargando…', vacio: 'Todavía no hay nada que mostrar.', error: 'No se pudo cargar.' }[estado]
  return (
    <div className={`ui-estado ui-estado--${estado}`} role={estado === 'error' ? 'alert' : 'status'}>
      <p className="ui-estado__texto">{texto}</p>
      {estado === 'error' && alReintentar && <Button variante="secundario" onClick={alReintentar}>Reintentar</Button>}
    </div>
  )
}
