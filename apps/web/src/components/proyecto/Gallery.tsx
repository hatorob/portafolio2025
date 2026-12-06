import { useEffect, useRef, useState } from 'react'
import type { ProjectGalleryItem } from '../../../core/domain/entities'
import { useStorageUrl } from '../../hooks/storage/useStorageUrl'

function Imagen({ item, ...rest }: { item: ProjectGalleryItem } & React.ImgHTMLAttributes<HTMLImageElement>) {
  const src = useStorageUrl(item.imageKey)
  return src ? <img src={src} alt={item.alt} {...rest} /> : <div className="galeria__vacio" aria-hidden="true" />
}

/** Vista ampliada: `<dialog>` modal (foco atrapado y Escape del navegador), flechas ← → y pie de foto. */
function Lightbox({ items, index, onIndex, onClose }: { items: ProjectGalleryItem[]; index: number | null; onIndex: (i: number) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const open = index !== null
  const item = index !== null ? items[index] : undefined

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
    // El navegador no bloquea el desplazamiento del fondo con un diálogo modal.
    document.documentElement.style.overflow = open ? 'hidden' : ''
    return () => { document.documentElement.style.overflow = '' }
  }, [open])

  const go = (delta: -1 | 1) => { if (index !== null) onIndex((index + delta + items.length) % items.length) }

  return (
    <dialog
      ref={ref}
      className="visor"
      aria-label={item ? `Imagen ${index! + 1} de ${items.length}` : 'Galería'}
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose() }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1) }
        if (e.key === 'ArrowRight') { e.preventDefault(); go(1) }
      }}
    >
      {item && (
        <div className="visor__contenido">
          <button type="button" className="visor__cerrar" onClick={onClose} autoFocus>Cerrar</button>
          <Imagen item={item} className="visor__imagen" />
          <div className="visor__pie" aria-live="polite">
            <p className="visor__contador">{index! + 1} / {items.length}</p>
            {item.caption && <p className="visor__texto">{item.caption}</p>}
          </div>
          {items.length > 1 && (
            <div className="visor__nav">
              <button type="button" onClick={() => go(-1)} aria-label="Imagen anterior">←</button>
              <button type="button" onClick={() => go(1)} aria-label="Imagen siguiente">→</button>
            </div>
          )}
        </div>
      )}
    </dialog>
  )
}

/** Rejilla de capturas; cada una abre la vista ampliada. */
export function Gallery({ items, titleId }: { items: ProjectGalleryItem[]; titleId: string }) {
  const [index, setIndex] = useState<number | null>(null)
  const trigger = useRef<HTMLElement | null>(null)

  const close = () => { setIndex(null); trigger.current?.focus() }

  return (
    <section className="galeria" aria-labelledby={titleId}>
      <h2 id={titleId} className="caso__h2">Galería</h2>
      <ul className="galeria__lista">
        {items.map((item, i) => (
          <li key={item.imageKey}>
            <button type="button" className="galeria__miniatura" aria-label={`Ampliar: ${item.alt}`} onClick={(e) => { trigger.current = e.currentTarget; setIndex(i) }}>
              <Imagen item={item} loading="lazy" />
            </button>
            {item.caption && <p className="galeria__pie">{item.caption}</p>}
          </li>
        ))}
      </ul>
      <Lightbox items={items} index={index} onIndex={setIndex} onClose={close} />
    </section>
  )
}
