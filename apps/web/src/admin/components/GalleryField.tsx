import { useEffect, useState } from 'react'
import { Button } from '../../components/ui'
import { useStorageUrl } from '../../hooks/storage/useStorageUrl'
import { moveItem } from '../../lib/lista'
import './fields.scss'

/** Una imagen de la galería en edición: ya guardada (`imageKey`) o recién elegida (`file`, se sube al guardar). */
export interface GalleryDraft {
  id: string
  imageKey?: string
  file?: File
  alt: string
  caption: string
}

export const MAX_GALLERY = 12

interface Props {
  value: GalleryDraft[]
  onChange: (value: GalleryDraft[]) => void
  /** Se marca en rojo el texto alternativo vacío tras un intento de guardar. */
  mostrarErrores?: boolean
}

function Vista({ item }: { item: GalleryDraft }) {
  const saved = useStorageUrl(item.imageKey)
  const [local, setLocal] = useState('')
  useEffect(() => {
    if (!item.file) { setLocal(''); return }
    const url = URL.createObjectURL(item.file)
    setLocal(url)
    return () => URL.revokeObjectURL(url)
  }, [item.file])
  const src = local || saved
  return src ? <img className="galeria-edicion__vista" src={src} alt="" /> : <div className="galeria-edicion__vista" aria-hidden="true" />
}

/** Galería ordenable: vista previa, texto alternativo (obligatorio), pie de foto y orden. */
export function GalleryField({ value, onChange, mostrarErrores }: Props) {
  const patch = (id: string, change: Partial<GalleryDraft>) => onChange(value.map((v) => (v.id === id ? { ...v, ...change } : v)))
  const add = (files: FileList | null) => {
    if (!files) return
    const room = MAX_GALLERY - value.length
    const drafts = [...files].slice(0, room).map((file): GalleryDraft => ({ id: crypto.randomUUID(), file, alt: '', caption: '' }))
    onChange([...value, ...drafts])
  }

  return (
    <div className="galeria-edicion">
      {value.length > 0 && (
        <ol className="galeria-edicion__lista">
          {value.map((item, i) => {
            const falta = mostrarErrores && !item.alt.trim()
            return (
              <li key={item.id} className="galeria-edicion__item">
                <Vista item={item} />
                <div className="galeria-edicion__campos">
                  <label>
                    <span>Texto alternativo (obligatorio)</span>
                    <input className="ui-control" value={item.alt} aria-invalid={falta || undefined} onChange={(e) => patch(item.id, { alt: e.target.value })} maxLength={200} />
                  </label>
                  {falta && <p className="ui-campo__error" role="alert">Describe la imagen para quien no puede verla.</p>}
                  <label>
                    <span>Pie de foto (opcional)</span>
                    <input className="ui-control" value={item.caption} onChange={(e) => patch(item.id, { caption: e.target.value })} maxLength={200} />
                  </label>
                  <div className="galeria-edicion__acciones">
                    <Button variante="fantasma" disabled={i === 0} aria-label={`Subir imagen ${i + 1}`} onClick={() => onChange(moveItem(value, i, -1))}>↑</Button>
                    <Button variante="fantasma" disabled={i === value.length - 1} aria-label={`Bajar imagen ${i + 1}`} onClick={() => onChange(moveItem(value, i, 1))}>↓</Button>
                    <Button variante="fantasma" aria-label={`Quitar imagen ${i + 1}`} onClick={() => onChange(value.filter((v) => v.id !== item.id))}>Quitar</Button>
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      )}
      {value.length < MAX_GALLERY ? (
        <label className="galeria-edicion__agregar">
          <span>Añadir imágenes ({value.length}/{MAX_GALLERY})</span>
          <input type="file" accept="image/*" multiple onChange={(e) => { add(e.target.files); e.target.value = '' }} />
        </label>
      ) : (
        <p className="archivo__nombre">Máximo de {MAX_GALLERY} imágenes alcanzado.</p>
      )}
    </div>
  )
}
