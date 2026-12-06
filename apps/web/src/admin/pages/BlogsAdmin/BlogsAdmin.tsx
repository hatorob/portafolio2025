import type { Blog } from "../../../../core/domain/entities";
import { useMemo, useState } from "react";
import { Button, StatusBlock } from "../../../components/ui";
import { PageHeader } from "../../components/PageHeader";
import { EntityRow } from "../../components/EntityRow";
import { useBlogs } from "../../../hooks/blogs/useBlogs";
import { BlogFormsModal } from "./BlogsFormModal";
import "../../components/admin.scss";

export const BlogsAdmin = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedBlog, setSelectedBlog] = useState<Blog | null>(null);
  const { data: blogs = [], isLoading, error } = useBlogs();

  const sorted = useMemo(
    () => [...blogs].sort((a, b) => new Date(b.publishedAt || b.createdAt).getTime() - new Date(a.publishedAt || a.createdAt).getTime()),
    [blogs],
  );
  const sugerencias = useMemo(() => [...new Set(blogs.flatMap((b) => b.skills ?? []))].sort(), [blogs]);

  const open = (blog: Blog | null) => { setSelectedBlog(blog); setIsModalOpen(true); };
  const close = () => { setSelectedBlog(null); setIsModalOpen(false); };

  return (
    <>
      <PageHeader titulo="Blog" descripcion="Los artículos de /blog. Los borradores no se ven en el sitio." accion={<Button onClick={() => open(null)}>Crear artículo</Button>} />

      {isLoading && <StatusBlock estado="cargando" />}
      {error && <StatusBlock estado="error" mensaje="No se pudieron cargar los artículos." />}
      {!isLoading && !error && sorted.length === 0 && <StatusBlock estado="vacio" mensaje="Aún no hay artículos. Crea el primero." />}

      {sorted.length > 0 && (
        <ul className="admin-lista">
          {sorted.map((b) => (
            <EntityRow
              key={b.id}
              titulo={b.title}
              meta={`/${b.slug}`}
              estados={[b.published ? { texto: "Publicado", tono: "senal" } : { texto: "Borrador", tono: "aviso" }]}
              alEditar={() => open(b)}
            />
          ))}
        </ul>
      )}

      <BlogFormsModal isOpen={isModalOpen} selectedBlog={selectedBlog} onClose={close} sugerencias={sugerencias} />
    </>
  );
};
