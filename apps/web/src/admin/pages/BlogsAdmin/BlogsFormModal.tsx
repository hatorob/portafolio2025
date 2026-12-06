import type { Blog, CreateInput } from "../../../../core/domain/entities";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Check, Field, Input, Textarea } from "../../../components/ui";
import { FormDialog } from "../../components/FormDialog";
import { TagsInput } from "../../components/TagsInput";
import { FileField } from "../../components/FileField";
import { useToast } from "../../components/toast-context";
import { useCreateBlog } from "../../../hooks/blogs/useCreateBlog";
import { useUpdateBlog } from "../../../hooks/blogs/useUpdateBlog";
import { useDeleteBlog } from "../../../hooks/blogs/useDeleteBlog";
import { storageService } from "../../../services/storage.service";
import { slugify } from "../../../lib/slug";
import { toLocalInput } from "../../../lib/fechas";

type BlogForm = {
  title: string;
  slug: string;
  shortDescription: string;
  content: string;
  skills: string[];
  published: boolean;
  publishedAt: string;
};

type Props = {
  isOpen: boolean;
  selectedBlog: Blog | null;
  onClose: () => void;
  /** Etiquetas ya usadas en otros artículos, como sugerencias. */
  sugerencias?: string[];
};

const emptyForm = (b: Blog | null): BlogForm => ({
  title: b?.title ?? "",
  slug: b?.slug ?? "",
  shortDescription: b?.shortDescription ?? "",
  content: b?.content ?? "",
  skills: b?.skills ?? [],
  published: b?.published ?? false,
  publishedAt: toLocalInput(b?.publishedAt),
});

export const BlogFormsModal = ({ isOpen, selectedBlog, onClose, sugerencias }: Props) => {
  const toast = useToast();
  const { mutate: createBlog, isPending: isCreating } = useCreateBlog();
  const { mutate: updateBlog, isPending: isUpdating } = useUpdateBlog();
  const { mutate: deleteBlog, isPending: isDeleting } = useDeleteBlog();

  const { register, handleSubmit, reset, control, watch, setValue, formState: { errors, isDirty, dirtyFields } } = useForm<BlogForm>();
  const [error, setError] = useState<unknown>(null);
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setFile(null);
    reset(emptyForm(selectedBlog));
  }, [isOpen, selectedBlog, reset]);

  // El slug se propone desde el título mientras no se haya tocado a mano (solo al crear).
  const title = watch("title");
  useEffect(() => {
    if (!selectedBlog && !dirtyFields.slug) setValue("slug", slugify(title ?? ""));
  }, [title, selectedBlog, dirtyFields.slug, setValue]);

  const finish = (mensaje: string) => { toast(mensaje); onClose(); };

  const onSubmit = async (data: BlogForm) => {
    setError(null);
    const oldImageKey = selectedBlog?.coverImageKey || "";
    let coverImageKey = oldImageKey;
    try {
      if (file) coverImageKey = await storageService.uploadBlogImage(file);
    } catch (e) {
      setError(e);
      return;
    }

    const payload: CreateInput<Blog> = {
      title: data.title,
      slug: data.slug,
      shortDescription: data.shortDescription,
      content: data.content,
      coverImageKey,
      skills: data.skills,
      published: data.published,
    };
    if (data.published) {
      payload.publishedAt = data.publishedAt ? new Date(data.publishedAt).toISOString() : new Date().toISOString();
    }

    // Si no se pudo guardar, lo recién subido quedaría huérfano en el servidor.
    const onError = (e: unknown) => {
      setError(e);
      if (file) void storageService.removeFileQuietly(coverImageKey);
    };

    if (selectedBlog) {
      updateBlog({ id: selectedBlog.id, payload }, {
        onError,
        onSuccess: async () => {
          if (file && oldImageKey) await storageService.removeFileQuietly(oldImageKey);
          finish("Artículo guardado");
        },
      });
      return;
    }
    createBlog(payload, { onSuccess: () => finish("Artículo creado"), onError });
  };

  const handleDelete = () => {
    if (!selectedBlog) return;
    deleteBlog(selectedBlog.id, {
      onError: setError,
      onSuccess: async () => {
        if (selectedBlog.coverImageKey) await storageService.removeFileQuietly(selectedBlog.coverImageKey);
        finish("Artículo eliminado");
      },
    });
  };

  return (
    <FormDialog
      abierto={isOpen}
      titulo={selectedBlog ? "Editar artículo" : "Crear artículo"}
      alCerrar={onClose}
      alEnviar={handleSubmit(onSubmit)}
      sucio={isDirty || !!file}
      guardando={isCreating || isUpdating}
      error={error}
      alEliminar={selectedBlog ? handleDelete : undefined}
      eliminando={isDeleting}
      queEliminar={selectedBlog ? `el artículo «${selectedBlog.title}»` : undefined}
    >
      <Field etiqueta="Título" requerido error={errors.title && "Escribe un título"}>
        <Input {...register("title", { required: true })} />
      </Field>
      <Field etiqueta="Dirección (slug)" requerido ayuda="Se genera desde el título; puedes cambiarla. Solo minúsculas, números y guiones." error={errors.slug && "Escribe una dirección válida"}>
        <Input {...register("slug", { required: true, pattern: /^[a-z0-9]+(?:-[a-z0-9]+)*$/ })} />
      </Field>
      <div className="admin-ancho">
        <Field etiqueta="Descripción corta" requerido ayuda="Aparece en el listado y al compartir." error={errors.shortDescription && "Escribe una descripción"}>
          <Textarea rows={3} {...register("shortDescription", { required: true })} />
        </Field>
      </div>
      <div className="admin-ancho">
        <Field etiqueta="Contenido" requerido error={errors.content && "Escribe el contenido"}>
          <Textarea rows={14} {...register("content", { required: true })} />
        </Field>
      </div>
      <div className="admin-ancho">
        <Field etiqueta="Etiquetas" ayuda="Escribe y pulsa Intro o coma.">
          <Controller control={control} name="skills" render={({ field }) => <TagsInput value={field.value ?? []} onChange={field.onChange} sugerencias={sugerencias} />} />
        </Field>
      </div>
      <div className="admin-ancho">
        <Field etiqueta="Imagen de portada" ayuda="Si eliges una nueva, reemplaza a la actual al guardar.">
          <FileField actual={selectedBlog?.coverImageKey} file={file} onFile={setFile} accept="image/*" />
        </Field>
      </div>
      <Field etiqueta="Fecha de publicación" ayuda="Si queda vacía y está publicado, se usa la fecha de hoy.">
        <Input type="datetime-local" {...register("publishedAt")} />
      </Field>
      <div className="admin-ancho">
        <Check etiqueta="Publicado (visible en el sitio)" {...register("published")} />
      </div>
    </FormDialog>
  );
};
