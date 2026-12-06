import type { Experience, CreateInput } from "../../../../core/domain/entities";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Check, Field, Input, Textarea } from "../../../components/ui";
import { FormDialog } from "../../components/FormDialog";
import { TagsInput } from "../../components/TagsInput";
import { ListInput } from "../../components/ListInput";
import { useToast } from "../../components/toast-context";
import { useCreateExperience } from "../../../hooks/experiences/useCreateExperience";
import { useUpdateExperience } from "../../../hooks/experiences/useUpdateExperience";
import { useDeleteExperience } from "../../../hooks/experiences/useDeleteExperience";

type ExperienceForm = {
  company: string;
  companyDescription: string;
  role: string;
  area: string;
  responsibilities: string[];
  skills: string[];
  dateInit: string;
  dateEnd: string;
  current: boolean;
};

type Props = {
  isOpen: boolean;
  selectedExperience: Experience | null;
  onClose: () => void;
  /** Tecnologías ya usadas en otras experiencias, como sugerencias. */
  sugerencias?: string[];
};

const emptyForm = (e: Experience | null): ExperienceForm => ({
  company: e?.company ?? "",
  companyDescription: e?.companyDescription ?? "",
  role: e?.role ?? "",
  area: e?.area ?? "",
  responsibilities: e?.responsibilities ?? [],
  skills: e?.skills ?? [],
  dateInit: e?.dateInit ?? "",
  dateEnd: e?.dateEnd ?? "",
  current: e?.current ?? false,
});

export const ExperienceFormModal = ({ isOpen, selectedExperience, onClose, sugerencias }: Props) => {
  const toast = useToast();
  const { mutate: createExperience, isPending: isCreating } = useCreateExperience();
  const { mutate: updateExperience, isPending: isUpdating } = useUpdateExperience();
  const { mutate: deleteExperience, isPending: isDeleting } = useDeleteExperience();

  const { register, handleSubmit, reset, control, watch, formState: { errors, isDirty } } = useForm<ExperienceForm>();
  const [error, setError] = useState<unknown>(null);
  const current = watch("current");

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    reset(emptyForm(selectedExperience));
  }, [isOpen, selectedExperience, reset]);

  const finish = (mensaje: string) => { toast(mensaje); onClose(); };

  const onSubmit = (data: ExperienceForm) => {
    setError(null);
    const payload: CreateInput<Experience> = {
      company: data.company,
      companyDescription: data.companyDescription || "",
      role: data.role,
      area: data.area || "",
      // Las líneas vacías (añadidas y sin escribir) no se guardan.
      responsibilities: data.responsibilities.map((r) => r.trim()).filter(Boolean),
      skills: data.skills,
      dateInit: data.dateInit,
      current: data.current,
      // null (no omitirlo): al marcar "actual" o vaciar la fecha, la de fin guardada debe borrarse.
      dateEnd: !data.current && data.dateEnd ? data.dateEnd : null,
    };

    if (selectedExperience) {
      updateExperience({ id: selectedExperience.id, payload }, { onSuccess: () => finish("Experiencia guardada"), onError: setError });
      return;
    }
    createExperience(payload, { onSuccess: () => finish("Experiencia creada"), onError: setError });
  };

  const handleDelete = () => {
    if (!selectedExperience) return;
    deleteExperience(selectedExperience.id, { onSuccess: () => finish("Experiencia eliminada"), onError: setError });
  };

  return (
    <FormDialog
      abierto={isOpen}
      titulo={selectedExperience ? "Editar experiencia" : "Crear experiencia"}
      alCerrar={onClose}
      alEnviar={handleSubmit(onSubmit)}
      sucio={isDirty}
      guardando={isCreating || isUpdating}
      error={error}
      alEliminar={selectedExperience ? handleDelete : undefined}
      eliminando={isDeleting}
      queEliminar={selectedExperience ? `la experiencia en «${selectedExperience.company}»` : undefined}
    >
      <Field etiqueta="Empresa" requerido error={errors.company && "Escribe la empresa"}>
        <Input {...register("company", { required: true })} />
      </Field>
      <Field etiqueta="Rol" requerido error={errors.role && "Escribe el rol"}>
        <Input {...register("role", { required: true })} />
      </Field>
      <Field etiqueta="Área" ayuda="Opcional. Ej.: Desarrollo, Infraestructura.">
        <Input {...register("area")} />
      </Field>
      <Field etiqueta="Fecha de inicio" requerido error={errors.dateInit && "Indica la fecha de inicio"}>
        <Input type="date" {...register("dateInit", { required: true })} />
      </Field>
      <Field etiqueta="Fecha final" ayuda={current ? "No aplica: es tu trabajo actual." : undefined}>
        <Input type="date" disabled={current} {...register("dateEnd")} />
      </Field>
      <div>
        <Check etiqueta="Es mi trabajo actual" {...register("current")} />
      </div>
      <div className="admin-ancho">
        <Field etiqueta="Descripción de la empresa" ayuda="Opcional.">
          <Textarea rows={3} {...register("companyDescription")} />
        </Field>
      </div>
      <div className="admin-ancho">
        <Field etiqueta="Responsabilidades" ayuda="Una por línea; se muestran como lista.">
          <Controller control={control} name="responsibilities" render={({ field }) => <ListInput nombre="Responsabilidad" value={field.value ?? []} onChange={field.onChange} />} />
        </Field>
      </div>
      <div className="admin-ancho">
        <Field etiqueta="Tecnologías" ayuda="Escribe y pulsa Intro o coma.">
          <Controller control={control} name="skills" render={({ field }) => <TagsInput value={field.value ?? []} onChange={field.onChange} sugerencias={sugerencias} />} />
        </Field>
      </div>
    </FormDialog>
  );
};
