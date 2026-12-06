import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import type { SkillGroup } from "../../../../core/domain/entities";
import { Button, Field, Input, Pill, StatusBlock } from "../../../components/ui";
import { PageHeader } from "../../components/PageHeader";
import { FormDialog } from "../../components/FormDialog";
import { TagsInput } from "../../components/TagsInput";
import { useToast } from "../../components/toast-context";
import { useSkillGroups } from "../../../hooks/skillGroups/useSkillGroups";
import { useSkillGroupMutations } from "../../../hooks/skillGroups/useSkillGroupMutations";
import "../../components/admin.scss";

type GroupForm = { name: string; items: string[] };

function GroupDialog({ group, abierto, alCerrar, siguienteOrden }: { group: SkillGroup | null; abierto: boolean; alCerrar: () => void; siguienteOrden: number }) {
  const toast = useToast();
  const { create, update, remove } = useSkillGroupMutations();
  const { register, handleSubmit, reset, control, formState: { errors, isDirty } } = useForm<GroupForm>();
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    if (!abierto) return;
    setError(null);
    reset({ name: group?.name ?? "", items: group?.items ?? [] });
  }, [abierto, group, reset]);

  const listo = (mensaje: string) => { toast(mensaje); alCerrar(); };

  const onSubmit = (data: GroupForm) => {
    setError(null);
    if (group) {
      update.mutate({ id: group.id, data }, { onError: setError, onSuccess: () => listo("Grupo guardado") });
    } else {
      create.mutate({ ...data, order: siguienteOrden }, { onError: setError, onSuccess: () => listo("Grupo creado") });
    }
  };

  return (
    <FormDialog
      abierto={abierto}
      titulo={group ? "Editar grupo" : "Crear grupo"}
      alCerrar={alCerrar}
      alEnviar={handleSubmit(onSubmit)}
      sucio={isDirty}
      guardando={create.isPending || update.isPending}
      error={error}
      alEliminar={group ? () => remove.mutate(group.id, { onError: setError, onSuccess: () => listo("Grupo eliminado") }) : undefined}
      eliminando={remove.isPending}
      queEliminar={group ? `el grupo «${group.name}»` : undefined}
    >
      <div className="admin-ancho">
        <Field etiqueta="Nombre del grupo" requerido ayuda="Ej.: Backend, Frontend, Infraestructura." error={errors.name && "Escribe un nombre"}>
          <Input {...register("name", { required: true })} />
        </Field>
      </div>
      <div className="admin-ancho">
        <Field etiqueta="Habilidades" ayuda="Escribe y pulsa Intro o coma.">
          <Controller control={control} name="items" render={({ field }) => <TagsInput value={field.value ?? []} onChange={field.onChange} />} />
        </Field>
      </div>
    </FormDialog>
  );
}

export const SkillsAdmin = () => {
  const { data: groups = [], isLoading, error, refetch } = useSkillGroups();
  const { update } = useSkillGroupMutations();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<SkillGroup | null>(null);

  const edit = (g: SkillGroup | null) => { setSelected(g); setOpen(true); };

  // Mover = renumerar 0..n-1 y guardar solo los grupos cuyo número cambió.
  const move = (index: number, delta: -1 | 1) => {
    const next = [...groups];
    const [g] = next.splice(index, 1);
    next.splice(index + delta, 0, g);
    next.forEach((x, i) => { if (x.order !== i) update.mutate({ id: x.id, data: { order: i } }); });
  };

  return (
    <>
      <PageHeader titulo="Habilidades" descripcion="Los grupos de la sección «Habilidades». El orden de aquí es el del sitio." accion={<Button onClick={() => edit(null)}>Crear grupo</Button>} />

      {isLoading && <StatusBlock estado="cargando" />}
      {error && <StatusBlock estado="error" alReintentar={() => void refetch()} />}
      {!isLoading && !error && groups.length === 0 && <StatusBlock estado="vacio" mensaje="Aún no hay grupos. Crea el primero." />}

      {groups.length > 0 && (
        <ul className="admin-lista">
          {groups.map((g, i) => (
            <li key={g.id} className="admin-fila">
              <div className="admin-fila__texto">
                <span className="admin-fila__titulo">{g.name}</span>
                <span className="admin-fila__meta">{g.items.length ? g.items.join(", ") : "Sin habilidades"}</span>
              </div>
              <div className="admin-fila__estados"><Pill>{`Posición ${i + 1}`}</Pill></div>
              <div className="admin-orden">
                <Button variante="fantasma" disabled={i === 0 || update.isPending} aria-label={`Subir ${g.name}`} onClick={() => move(i, -1)}>↑</Button>
                <Button variante="fantasma" disabled={i === groups.length - 1 || update.isPending} aria-label={`Bajar ${g.name}`} onClick={() => move(i, 1)}>↓</Button>
              </div>
              <button type="button" className="admin-fila__editar" onClick={() => edit(g)} aria-label={`Editar ${g.name}`}>Editar</button>
            </li>
          ))}
        </ul>
      )}

      <GroupDialog group={selected} abierto={open} alCerrar={() => setOpen(false)} siguienteOrden={groups.length} />
    </>
  );
};
