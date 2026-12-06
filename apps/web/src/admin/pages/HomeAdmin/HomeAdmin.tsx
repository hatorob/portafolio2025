import { Link } from "react-router-dom";
import { Card } from "../../../components/ui";
import { PageHeader } from "../../components/PageHeader";
import { useProjects } from "../../../hooks/projects/useProjects";
import { useBlogs } from "../../../hooks/blogs/useBlogs";
import { useExperiences } from "../../../hooks/experiences/useExperiences";
import "../../components/admin.scss";

function Conteo({ to, titulo, total, detalle }: { to: string; titulo: string; total?: number; detalle: string }) {
  return (
    <Link to={to} className="admin-conteo">
      <Card>
        <span className="admin-conteo__numero">{total ?? "–"}</span>
        <span className="admin-conteo__titulo">{titulo}</span>
        <span className="admin-conteo__detalle">{detalle}</span>
      </Card>
    </Link>
  );
}

export const HomeAdmin = () => {
  const { data: projects } = useProjects();
  const { data: blogs } = useBlogs();
  const { data: experiences } = useExperiences();

  const publicados = projects?.filter((p) => p.published).length ?? 0;
  const blogsPublicados = blogs?.filter((b) => b.published).length ?? 0;

  return (
    <>
      <PageHeader titulo="Inicio" descripcion="Un vistazo a lo que hay publicado. Entra a cada sección para editarlo." />
      <div className="admin-conteos">
        <Conteo to="/admin/proyectos" titulo="Proyectos" total={projects?.length} detalle={`${publicados} publicados · ${(projects?.length ?? 0) - publicados} borradores`} />
        <Conteo to="/admin/blogs" titulo="Artículos" total={blogs?.length} detalle={`${blogsPublicados} publicados · ${(blogs?.length ?? 0) - blogsPublicados} borradores`} />
        <Conteo to="/admin/experiencia" titulo="Experiencias" total={experiences?.length} detalle="Aparecen en «Del cable al código»" />
      </div>
    </>
  );
};
