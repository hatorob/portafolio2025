import type { SiteStat } from '../../../core/domain/entities'
import { isLongStat } from '../../lib/home'
import './Stats.scss'

/** Cifras de la portada (hasta 4, las edita el administrador). */
export function Stats({ stats }: { stats: SiteStat[] }) {
  if (stats.length === 0) return null
  return (
    <section className="cifras" aria-label="En cifras">
      <ul className="cifras__lista">
        {stats.map((s) => (
          <li key={s.label} className="cifras__item">
            <span className={`cifras__valor${isLongStat(s.value) ? ' cifras__valor--texto' : ''}`}>{s.value}</span>
            <span className="cifras__etiqueta">{s.label}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
