import './Chip.scss'

/** Etiqueta pequeña (tecnologías, habilidades). Con `alPulsar` es un botón de selección (aria-pressed). */
export function Chip({ children, activo, alPulsar }: { children: string; activo?: boolean; alPulsar?: () => void }) {
  if (!alPulsar) return <span className="ui-chip">{children}</span>
  return (
    <button type="button" className="ui-chip ui-chip--boton" aria-pressed={!!activo} onClick={alPulsar}>
      {children}
    </button>
  )
}
