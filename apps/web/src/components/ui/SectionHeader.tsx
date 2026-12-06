import type { ReactNode } from 'react'
import './SectionHeader.scss'

/** Cabecera de sección: kicker (mono), título y subtítulo. El nivel del título lo decide quien la usa. */
export function SectionHeader({ kicker, titulo, subtitulo, nivel = 2, id }: {
  kicker?: ReactNode; titulo: string; subtitulo?: string; nivel?: 1 | 2 | 3; id?: string
}) {
  const Titulo = `h${nivel}` as 'h1' | 'h2' | 'h3'
  return (
    <header className="ui-cabecera">
      {kicker && <p className="ui-cabecera__kicker">{kicker}</p>}
      <Titulo id={id} className="ui-cabecera__titulo">{titulo}</Titulo>
      {subtitulo && <p className="ui-cabecera__subtitulo">{subtitulo}</p>}
    </header>
  )
}
