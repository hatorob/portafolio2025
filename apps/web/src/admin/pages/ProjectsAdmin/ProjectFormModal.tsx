import type { CreateInput, Project } from "../../../../core/domain/entities";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Check, Field, Input, Select, Textarea } from "../../../components/ui";
import { FormDialog } from "../../components/FormDialog";
import { ControlledList, ControlledTags } from "../../components/ControlledFields";
import { FileField } from "../../components/FileField";
import { GalleryField, type GalleryDraft } from "../../components/GalleryField";
import { useToast } from "../../components/toast-context";
import { useCreateProject } from "../../../hooks/projects/useCreateProject";
import { useUpdateProject } from "../../../hooks/projects/useUpdateProject";
import { useDeleteProject } from "../../../hooks/projects/useDeleteProject";
import { storageService } from "../../../services/storage.service";
import { slugify } from "../../../lib/slug";
import { toLocalInput } from "../../../lib/fechas";
import { canonicalSkills, skillSuggestions } from "../../../lib/stack";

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
  client: string;
  role: string;
  periodStart: string;
  periodEnd: string;
  challenge: string;
  contributions: string[];
  results: string[];
  gallery: GalleryDraft[];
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
  client: p?.client ?? "",
  role: p?.role ?? "",
  periodStart: p?.periodStart ?? "",
  periodEnd: p?.periodEnd ?? "",
  challenge: p?.challenge ?? "",
  contributions: p?.contributions ?? [],
  results: p?.results ?? [],
  gallery: (p?.gallery ?? []).map((g) => ({ id: g.imageKey, imageKey: g.imageKey, alt: g.alt, caption: g.caption ?? "" })),
});

const clean = (list: string[]) => list.map((s) => s.trim()).filter(Boolean);

export const ProjectFormModal = ({ isOpen, selectedProject, onClose, sugerencias }: Props) => {
  const toast = useToast();
  const { mutate: createProject, isPending: isCreating } = useCreateProject();
  const { mutate: updateProject, isPending: isUpdating } = useUpdateProject();
  const { mutate: deleteProject, isPending: isDeleting } = useDeleteProject();

  const { register, handleSubmit, reset, control, watch, setValue, getValues, formState: { errors, isDirty, dirtyFields } } = useForm<ProjectForm>();
  const [error, setError] = useState<unknown>(null);
  const [file, setFile] = useState<File | null>(null);
  const [galleryChecked, setGalleryChecked] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setFile(null);
    setGalleryChecked(false);
    reset(emptyForm(selectedProject));
  }, [isOpen, selectedProject, reset]);

  // El slug se propone desde el título mientras no se haya tocado a mano (solo al crear).
  const title = watch("title");
  useEffect(() => {
    if (!selectedProject && !dirtyFields.slug) setValue("slug", slugify(title ?? ""));
  }, [title, selectedProject, dirtyFields.slug, setValue]);

  const finish = (mensaje: string) => { toast(mensaje); onClose(); };
  const savedGalleryKeys = (selectedProject?.gallery ?? []).map((g) => g.imageKey);

  const onSubmit = async (data: ProjectForm) => {
    setError(null);
    // Cada imagen de la galería necesita su texto alternativo (accesibilidad): se avisa antes de subir nada.
    if (data.gallery.some((g) => !g.alt.trim())) { setGalleryChecked(true); return; }

    const oldImageKey = selectedProject?.imageKey || "";
    let imageKey = oldImageKey;
    const uploaded: string[] = [];
    const galleryKeys = new Map<string, string>();
    try {
      if (file) { imageKey = await storageService.uploadProjectImage(file); uploaded.push(imageKey); }
      for (const g of data.gallery) {
        if (g.file) { const key = await storageService.uploadProjectImage(g.file); uploaded.push(key); galleryKeys.set(g.id, key); }
      }
    } catch (e) {
      setError(e);
      uploaded.forEach((key) => void storageService.removeFileQuietly(key));
      return;
    }

    const gallery = data.gallery.map((g) => ({ imageKey: g.imageKey ?? galleryKeys.get(g.id)!, alt: g.alt.trim(), caption: g.caption.trim() || null }));
    const payload: CreateInput<Project> = {
      title: data.title,
      slug: data.slug,
      shortDescription: data.shortDescription,
      imageKey,
      // null (no undefined): al editar, vaciar el campo debe borrarlo.
      impact: data.impact || null,
      demoUrl: data.demoUrl || null,
      repoUrl: data.repoUrl || null,
      // Se guardan con el nombre canónico («react.js» → «React»).
      skills: canonicalSkills(data.skills),
      type: data.type,
      // Un campo numérico vacío llega como NaN.
      priority: Number.isFinite(data.priority) ? data.priority : 0,
      featured: data.featured,
      published: data.published,
      adminEmail: selectedProject?.adminEmail || "",
      client: data.client.trim() || null,
      role: data.role.trim() || null,
      periodStart: data.periodStart || null,
      periodEnd: data.periodStart && data.periodEnd ? data.periodEnd : null,
      challenge: data.challenge.trim() || null,
      contributions: clean(data.contributions),
      results: clean(data.results),
      gallery,
    };
    if (data.published) {
      payload.publishedAt = data.publishedAt ? new Date(data.publishedAt).toISOString() : new Date().toISOString();
    }

    // Si no se pudo guardar, lo recién subido quedaría huérfano en el servidor.
    const onError = (e: unknown) => {
      setError(e);
      uploaded.forEach((key) => void storageService.removeFileQuietly(key));
    };
    // Lo que ya no se usa tras guardar: la imagen principal reemplazada y las de la galería que se quitaron.
    const cleanup = async () => {
      const stale = [...(file && oldImageKey ? [oldImageKey] : []), ...savedGalleryKeys.filter((k) => !gallery.some((g) => g.imageKey === k))];
      await Promise.all(stale.map((k) => storageService.removeFileQuietly(k)));
    };

    if (selectedProject) {
      updateProject({ id: selectedProject.id, payload }, {
        onError,
        onSuccess: async () => { await cleanup(); finish("Proyecto guardado"); },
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
        await Promise.all([selectedProject.imageKey, ...savedGalleryKeys].filter((k): k is string => !!k).map((k) => storageService.removeFileQuietly(k)));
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
      <fieldset className="admin-grupo">
        <legend>Básico</legend>
        <div className="admin-form__campos">
          <Field etiqueta="Título" requerido error={errors.title && "Escribe un título"}>
            <Input {...register("title", { required: true })} />
          </Field>
          <Field etiqueta="Dirección (slug)" requerido ayuda="Se genera desde el título; puedes cambiarla. Solo minúsculas, números y guiones." error={errors.slug && "Escribe una dirección válida"}>
            <Input {...register("slug", { required: true, pattern: /^[a-z0-9]+(?:-[a-z0-9]+)*$/ })} />
          </Field>
          <div className="admin-ancho">
            <Field etiqueta="Descripción corta" requerido ayuda="Se muestra en las tarjetas; si el proyecto no tiene reto, aportes ni resultados, también es el texto de la página." error={errors.shortDescription && "Escribe una descripción"}>
              <Textarea rows={3} {...register("shortDescription", { required: true })} />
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
          <Field etiqueta="Fecha de publicación" ayuda="Si queda vacía y está publicado, se usa la fecha de hoy.">
            <Input type="datetime-local" {...register("publishedAt")} />
          </Field>
          <div className="admin-ancho">
            <Check etiqueta="Publicado (visible en el sitio)" {...register("published")} />
            <Check etiqueta="Destacado en la portada" {...register("featured")} />
          </div>
        </div>
      </fieldset>

      <fieldset className="admin-grupo">
        <legend>Cabecera</legend>
        <div className="admin-form__campos">
          <div className="admin-ancho">
            <Field etiqueta="Frase de impacto" ayuda="Una frase con el resultado, bajo el título de la página. Opcional.">
              <Input {...register("impact")} />
            </Field>
          </div>
          <Field etiqueta="Sitio o demo (URL)" ayuda="Activa el botón «Ver sitio».">
            <Input type="url" {...register("demoUrl")} />
          </Field>
          <Field etiqueta="Repositorio (URL)" ayuda="Activa el botón «Código».">
            <Input type="url" {...register("repoUrl")} />
          </Field>
        </div>
      </fieldset>

      <fieldset className="admin-grupo">
        <legend>Ficha</legend>
        <div className="admin-form__campos">
          <Field etiqueta="Cliente" ayuda="Opcional.">
            <Input {...register("client")} />
          </Field>
          <Field etiqueta="Tu rol" ayuda="Opcional. Ej.: Desarrollador full stack.">
            <Input {...register("role")} />
          </Field>
          <Field etiqueta="Inicio" ayuda="Opcional.">
            <Input type="date" {...register("periodStart")} />
          </Field>
          <Field etiqueta="Fin" ayuda="Vacío con inicio = proyecto en curso." error={errors.periodEnd && "El fin no puede ser anterior al inicio"}>
            <Input type="date" {...register("periodEnd", { validate: (v) => !v || !getValues("periodStart") || v >= getValues("periodStart") })} />
          </Field>
        </div>
      </fieldset>

      <fieldset className="admin-grupo">
        <legend>Caso de estudio</legend>
        <div className="admin-form__campos">
          <div className="admin-ancho">
            <Field etiqueta="El reto" ayuda="Los saltos de línea se respetan. Si dejas vacíos reto, aportes y resultados, la página muestra la descripción corta.">
              <Textarea rows={5} {...register("challenge")} />
            </Field>
          </div>
          <div className="admin-ancho">
            <Field etiqueta="Qué hice" ayuda="Una viñeta por línea. Hasta 12.">
              <ControlledList control={control} name="contributions" nombre="Aporte" grupo="Aportes" />
            </Field>
          </div>
          <div className="admin-ancho">
            <Field etiqueta="Resultado" ayuda="Una viñeta por línea. Si empieza con una cifra («40 % menos tiempo»), se resalta. Hasta 8.">
              <ControlledList control={control} name="results" nombre="Resultado" grupo="Resultados" />
            </Field>
          </div>
        </div>
      </fieldset>

      <fieldset className="admin-grupo">
        <legend>Imágenes</legend>
        <div className="admin-form__campos">
          <div className="admin-ancho">
            <Field etiqueta="Imagen principal" ayuda="Es la captura grande de la página y la que se ve al compartir. Si eliges una nueva, reemplaza a la actual al guardar.">
              <FileField actual={selectedProject?.imageKey} file={file} onFile={setFile} accept="image/*" />
            </Field>
          </div>
          <div className="admin-ancho">
            <p className="ui-campo__etiqueta">Galería</p>
            <Controller control={control} name="gallery" render={({ field }) => <GalleryField value={field.value ?? []} onChange={field.onChange} mostrarErrores={galleryChecked} />} />
          </div>
        </div>
      </fieldset>

      <fieldset className="admin-grupo">
        <legend>Stack</legend>
        <div className="admin-form__campos">
          <div className="admin-ancho">
            <Field etiqueta="Tecnologías" ayuda="Escribe y pulsa Intro o coma. Se guardan con su nombre habitual («react.js» → «React»).">
              <ControlledTags control={control} name="skills" sugerencias={skillSuggestions(sugerencias)} />
            </Field>
          </div>
        </div>
      </fieldset>
    </FormDialog>
  );
};
