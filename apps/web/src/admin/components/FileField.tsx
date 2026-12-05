import { useEffect, useState } from 'react'
import { useStorageUrl } from '../../hooks/storage/useStorageUrl'
import './fields.scss'

interface Props {
  /** Clave del archivo ya guardado (se muestra como vista previa si es una imagen). */
  actual?: string | null
  file: File | null
  onFile: (file: File | null) => void
  accept: string
  /** Una imagen se previsualiza; un PDF solo muestra su nombre. */
  tipo?: 'imagen' | 'pdf'
  id?: string
  'aria-describedby'?: string
}

/** Subida de un archivo con vista previa de la imagen actual o de la elegida. El archivo se sube al guardar el formulario. */
export function FileField({ actual, file, onFile, accept, tipo = 'imagen', id, ...aria }: Props) {
  const saved = useStorageUrl(actual)
  const [local, setLocal] = useState('')

  useEffect(() => {
    if (!file || tipo !== 'imagen') { setLocal(''); return }
    const url = URL.createObjectURL(file)
    setLocal(url)
    return () => URL.revokeObjectURL(url)
  }, [file, tipo])

  const preview = local || (tipo === 'imagen' ? saved : '')

  return (
    <div className="archivo">
      {preview && <img className="archivo__vista" src={preview} alt="Vista previa" />}
      {tipo === 'pdf' && (file ? <p className="archivo__nombre">{file.name}</p> : actual && <p className="archivo__nombre">Ya hay un archivo guardado</p>)}
      <input id={id} {...aria} type="file" accept={accept} onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
    </div>
  )
}
