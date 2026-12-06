import { useController } from 'react-hook-form'
import type { Control, FieldValues, Path, PathValue } from 'react-hook-form'
import { TagsInput } from './TagsInput'
import { ListInput } from './ListInput'

type Common<T extends FieldValues> = { control: Control<T>; name: Path<T>; id?: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }

/** TagsInput conectado a react-hook-form; recibe el `id` de su `Field` para que la etiqueta quede asociada. */
export function ControlledTags<T extends FieldValues>({ control, name, sugerencias, ...aria }: Common<T> & { sugerencias?: string[] }) {
  const { field } = useController({ control, name })
  return <TagsInput {...aria} value={(field.value ?? []) as string[]} onChange={(v) => field.onChange(v as PathValue<T, Path<T>>)} sugerencias={sugerencias} />
}

/** ListInput conectado a react-hook-form. */
export function ControlledList<T extends FieldValues>({ control, name, nombre, grupo, ...aria }: Common<T> & { nombre: string; grupo: string }) {
  const { field } = useController({ control, name })
  return <ListInput {...aria} nombre={nombre} grupo={grupo} value={(field.value ?? []) as string[]} onChange={(v) => field.onChange(v as PathValue<T, Path<T>>)} />
}
