import type { CreateInput, Project } from "../../../../core/domain/entities";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Check, Field, Input, Select, Textarea } from "../../../components/ui";
import { FormDialog } from "../../components/FormDialog";
import { TagsInput } from "../../components/TagsInput";
import { FileField } from "../../components/FileField";
import { useToast } from "../../components/toast-context";
import { useCreateProject } from "../../../hooks/projects/useCreateProject";
import { useUpdateProject } from "../../../hooks/projects/useUpdateProject";
import { useDeleteProject } from "../../../hooks/projects/useDeleteProject";
import { storageService } from "../../../services/storage.service";
import { slugify } from "../../../lib/slug";
import { toLocalInput } from "../../../lib/fechas";

type ProjectForm = {
  title: string;
  slug: string;
  shortDescription: string;
  impact: string;
  demoUrl: string;
  repoUrl: string;
  skills: string[];
  type: "PROFESSIONAL" | "ACADEMIC";
  priority: number;
  featured: boolean;
  published: boolean;
  publishedAt: string;
};

type Props = {
  isOpen: boolean;
  selectedProject: Project | null;
  onClose: () => void;
  /** Tecnologías ya usadas en otros proyectos, como sugerencias. */
  sugerencias?: string[];
};

const emptyForm = (p: Project | null): ProjectForm => ({
  title: p?.title ?? "",
  slug: p?.slug ?? "",
  shortDescription: p?.shortDescription ?? "",
  impact: p?.impact ?? "",
  demoUrl: p?.demoUrl ?? "",
  repoUrl: p?.repoUrl ?? "",
  skills: p?.skills ?? [],
  type: p?.type ?? "PROFESSIONAL",
  priority: p?.priority ?? 0,
  featured: p?.featured ?? false,
  published: p?.published ?? false,
  publishedAt: toLocalInput(p?.publishedAt),
});

export const ProjectFormModal = ({ isOpen, selectedProject, onClose, sugerencias }: Props) => {
  const toast = useToast();
  const { mutate: createProject, isPending: isCreating } = useCreateProject();
  const { mutate: updateProject, isPending: isUpdating } = useUpdateProject();
  const { mutate: deleteProject, isPending: isDeleting } = useDeleteProject();

  const { register, handleSubmit, reset, control, watch, setValue, formState: { errors, isDirty, dirtyFields } } = useForm<ProjectForm>();
  const [error, setError] = useState<unknown>(null);
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setFile(null);
    reset(emptyForm(selectedProject));
  }, [isOpen, selectedProject, reset]);

  // El slug se propone desde el título mientras no se haya tocado a mano (solo al crear).
  const title = watch("title");
  useEffect(() => {
    if (!selectedProject && !dirtyFields.slug) setValue("slug", slugify(title ?? ""));
  }, [title, selectedProject, dirtyFields.slug, setValue]);

  const finish = (mensaje: string) => { toast(mensaje); onClose(); };

  const onSubmit = async (data: ProjectForm) => {
    setError(null);
    const oldImageKey = selectedProject?.imageKey || "";
    let imageKey = oldImageKey;
    try {
      if (file) imageKey = await storageService.uploadProjectImage(file);
    } catch (e) {
      setError(e);
      return;
    }

    const payload: CreateInput<Project> = {
      title: data.title,
      slug: data.slug,
      shortDescription: data.shortDescription,
      imageKey,
      // null (no undefined): al editar, vaciar el campo debe borrarlo.
      impact: data.impact || null,
      demoUrl: data.demoUrl || null,
      repoUrl: data.repoUrl || null,
      skills: data.skills,
      type: data.type,
      // Un campo numérico vacío llega como NaN.
      priority: Number.isFinite(data.priority) ? data.priority : 0,
      featured: data.featured,
      published: data.published,
      adminEmail: selectedProject?.adminEmail || "",
    };
    if (data.published) {
      payload.publishedAt = data.publishedAt ? new Date(data.publishedAt).toISOString() : new Date().toISOString();
    }

    // Si no se pudo guardar, lo recién subido quedaría huérfano en el servidor.
    const onError = (e: unknown) => {
      setError(e);
      if (file) void storageService.removeFileQuietly(imageKey);
    };

    if (selectedProject) {
      updateProject({ id: selectedProject.id, payload }, {
        onError,
        onSuccess: async () => {
          if (file && oldImageKey) await storageService.removeFileQuietly(oldImageKey);
          finish("Proyecto guardado");
        },
      });
      return;
    }
    createProject(payload, { onSuccess: () => finish("Proyecto creado"), onError });
  };

  const handleDelete = () => {
    if (!selectedProject) return;
    deleteProject(selectedProject.id, {
      onError: setError,
      onSuccess: async () => {
        if (selectedProject.imageKey) await storageService.removeFileQuietly(selectedProject.imageKey);
        finish("Proyecto eliminado");
      },
    });
  };

  return (
    <FormDialog
      abierto={isOpen}
      titulo={selectedProject ? "Editar proyecto" : "Crear proyecto"}
      alCerrar={onClose}
      alEnviar={handleSubmit(onSubmit)}
      sucio={isDirty || !!file}
      guardando={isCreating || isUpdating}
      error={error}
      alEliminar={selectedProject ? handleDelete : undefined}
      eliminando={isDeleting}
      queEliminar={selectedProject ? `el proyecto «${selectedProject.title}»` : undefined}
    >
      <Field etiqueta="Título" requerido error={errors.title && "Escribe un título"}>
        <Input {...register("title", { required: true })} />
      </Field>
      <Field etiqueta="Dirección (slug)" requerido ayuda="Se genera desde el título; puedes cambiarla. Solo minúsculas, números y guiones." error={errors.slug && "Escribe una dirección válida"}>
        <Input {...register("slug", { required: true, pattern: /^[a-z0-9]+(?:-[a-z0-9]+)*$/ })} />
      </Field>
      <div className="admin-ancho">
        <Field etiqueta="Descripción corta" requerido error={errors.shortDescription && "Escribe una descripción"}>
          <Textarea rows={3} {...register("shortDescription", { required: true })} />
        </Field>
      </div>
      <div className="admin-ancho">
        <Field etiqueta="Impacto" ayuda="Una frase con el resultado (se muestra destacada en la tarjeta). Opcional.">
          <Input {...register("impact")} />
        </Field>
      </div>
      <Field etiqueta="Tipo">
        <Select {...register("type")}>
          <option value="PROFESSIONAL">Profesional</option>
          <option value="ACADEMIC">Académico</option>
        </Select>
      </Field>
      <Field etiqueta="Prioridad" ayuda="Menor número, aparece antes.">
        <Input type="number" {...register("priority", { valueAsNumber: true })} />
      </Field>
      <Field etiqueta="Demo (URL)">
        <Input type="url" {...register("demoUrl")} />
      </Field>
      <Field etiqueta="Repositorio (URL)">
        <Input type="url" {...register("repoUrl")} />
      </Field>
      <div className="admin-ancho">
        <Field etiqueta="Tecnologías" ayuda="Escribe y pulsa Intro o coma.">
          <Controller control={control} name="skills" render={({ field }) => <TagsInput value={field.value ?? []} onChange={field.onChange} sugerencias={sugerencias} />} />
        </Field>
      </div>
      <div className="admin-ancho">
        <Field etiqueta="Imagen del proyecto" ayuda="Si eliges una nueva, reemplaza a la actual al guardar.">
          <FileField actual={selectedProject?.imageKey} file={file} onFile={setFile} accept="image/*" />
        </Field>
      </div>
      <Field etiqueta="Fecha de publicación" ayuda="Si queda vacía y está publicado, se usa la fecha de hoy.">
        <Input type="datetime-local" {...register("publishedAt")} />
      </Field>
      <div className="admin-ancho">
        <Check etiqueta="Publicado (visible en el sitio)" {...register("published")} />
        <Check etiqueta="Destacado en la portada" {...register("featured")} />
      </div>
    </FormDialog>
  );
};
