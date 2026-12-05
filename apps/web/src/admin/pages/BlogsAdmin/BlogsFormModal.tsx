import type { Blog, CreateInput } from "../../../../core/domain/entities";
import { useEffect, useState } from "react";
import { FormError } from "../../components/FormError";
import { useForm } from "react-hook-form";
import { useCreateBlog } from "../../../hooks/blogs/useCreateBlog";
import { useUpdateBlog } from "../../../hooks/blogs/useUpdateBlog";
import { useDeleteBlog } from "../../../hooks/blogs/useDeleteBlog";
import { storageService } from "../../../services/storage.service";

type BlogForm = {
  title: string;
  slug: string;
  shortDescription: string;
  content: string;
  coverImageKey?: string;
  coverImageFile?: FileList;
  skills?: string;
  published?: boolean;
  publishedAt?: string;
};

type Props = {
  isOpen: boolean;
  selectedBlog: Blog | null;
  onClose: () => void;
};

export const BlogFormsModal = ({ isOpen, selectedBlog, onClose }: Props) => {
  const { mutate: createBlog, isPending: isCreating } = useCreateBlog();
  const { mutate: updateBlog, isPending: isUpdating } = useUpdateBlog();
  const { mutate: deleteBlog, isPending: isDeleting } = useDeleteBlog();

  const { register, handleSubmit, reset } = useForm<BlogForm>();
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);

    reset({
      title: selectedBlog?.title ?? "",
      slug: selectedBlog?.slug ?? "",
      shortDescription: selectedBlog?.shortDescription ?? "",
      content: selectedBlog?.content ?? "",
      coverImageKey: selectedBlog?.coverImageKey ?? "",
      skills: selectedBlog?.skills?.join(", ") ?? "",
      published: selectedBlog?.published ?? false,
      publishedAt: selectedBlog?.publishedAt
        ? selectedBlog.publishedAt.slice(0, 16)
        : "",
    });
  }, [isOpen, selectedBlog, reset]);

  const normalizeArray = (value?: string) => {
    if (!value) return [];

    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  };

  const buildPayload = async (data: BlogForm) => {
    let coverImageKey = selectedBlog?.coverImageKey || "";

    const file = data.coverImageFile?.[0];

    if (file) {
      coverImageKey = await storageService.uploadBlogImage(file);
    }

    const payload: CreateInput<Blog> = {
      title: data.title,
      slug: data.slug,
      shortDescription: data.shortDescription,
      content: data.content,
      coverImageKey,
      skills: normalizeArray(data.skills),
      published: !!data.published,
    };

    if (data.published) {
      payload.publishedAt = data.publishedAt
        ? new Date(data.publishedAt).toISOString()
        : new Date().toISOString();
    }

    return {
      payload,
      newImageUploaded: !!file,
      oldImageKey: selectedBlog?.coverImageKey || "",
      uploadedKeys: file ? [coverImageKey] : [],
    };
  };

  const onSubmit = async (data: BlogForm) => {
    setError(null);
    let built: Awaited<ReturnType<typeof buildPayload>>;
    try {
      built = await buildPayload(data);
    } catch (e) {
      setError(e);
      return;
    }
    const { payload, newImageUploaded, oldImageKey, uploadedKeys } = built;
    // Si no se pudo guardar, lo recién subido quedaría huérfano en el servidor.
    const onError = (e: unknown) => {
      setError(e);
      uploadedKeys.forEach((key) => void storageService.removeFileQuietly(key));
    };

    if (selectedBlog) {
      updateBlog(
        {
          id: selectedBlog.id,
          payload,
        },
        {
          onError,
          onSuccess: async () => {
            if (newImageUploaded && oldImageKey) {
              await storageService.removeFileQuietly(oldImageKey);
            }

            onClose();
          },
        }
      );

      return;
    }

    createBlog(payload, {
      onSuccess: onClose,
      onError,
    });
  };

  const handleDelete = () => {
    if (!selectedBlog) return;

    deleteBlog(selectedBlog.id, {
      onError: setError,
      onSuccess: async () => {
        if (selectedBlog.coverImageKey) {
          await storageService.removeFileQuietly(selectedBlog.coverImageKey);
        }

        onClose();
      },
    });
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.4)",
        display: "grid",
        placeItems: "center",
        zIndex: 999,
      }}
    >
      <div
        className="container-form"
        style={{
          background: "#fff",
          padding: "20px",
          maxWidth: "90%",
          maxHeight: "90vh",
          overflow: "auto",
        }}
      >
        <h2>{selectedBlog ? "Editar blog" : "Crear blog"}</h2>

        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="form">
            <div className="form-items form-fields">
              <div>
                <label>Título</label>
                <input type="text" {...register("title", { required: true })} />
              </div>

              <div>
                <label>Slug</label>
                <input type="text" {...register("slug", { required: true })} />
              </div>

              <div>
                <label>Skills separadas por coma</label>
                <input type="text" {...register("skills")} />
              </div>

              <div>
                <label>
                  <input type="checkbox" {...register("published")} />
                  Publicado
                </label>
              </div>

              <div>
                <label>Fecha publicación</label>
                <input type="datetime-local" {...register("publishedAt")} />
              </div>

            </div>

            <div className="form-fields-txt">
              <div>
                <label>Contenido</label>
                <textarea rows={8} {...register("content", { required: true })} />
              </div>

              <div>
                <label>Descripción corta</label>
                <textarea rows={4} {...register("shortDescription", { required: true })} />
              </div>

              <div>
                <label>Imagen de portada</label>
                <input type="file" accept="image/*" {...register("coverImageFile")} />
              </div>

              {selectedBlog?.coverImageKey && (
                <small>Imagen actual: {selectedBlog.coverImageKey}</small>
              )}
            </div>

            <FormError error={error} />

            <div style={{ marginTop: "16px", display: "flex", gap: "8px" }}>
              <button type="submit" disabled={isCreating || isUpdating}>
                {selectedBlog
                  ? isUpdating
                    ? "Actualizando..."
                    : "Actualizar"
                  : isCreating
                  ? "Creando..."
                  : "Crear"}
              </button>

              <button type="button" onClick={onClose}>
                Cancelar
              </button>

              {selectedBlog && (
                <button type="button" onClick={handleDelete} disabled={isDeleting}>
                  {isDeleting ? "Eliminando..." : "Eliminar"}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};