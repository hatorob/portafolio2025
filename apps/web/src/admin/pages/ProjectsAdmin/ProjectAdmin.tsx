import type { Project } from "../../../../core/domain/entities";
import { useMemo, useState } from "react";
import { Button, StatusBlock } from "../../../components/ui";
import { PageHeader } from "../../components/PageHeader";
import { EntityRow } from "../../components/EntityRow";
import { ProjectFormModal } from "./ProjectFormModal";
import { useProjects } from "../../../hooks/projects/useProjects";
import "../../components/admin.scss";

export const ProjectAdmin = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const { data: projects = [], isLoading, error } = useProjects();

  const sorted = useMemo(() => [...projects].sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0)), [projects]);
  const sugerencias = useMemo(() => [...new Set(projects.flatMap((p) => p.skills))].sort(), [projects]);

  const open = (project: Project | null) => { setSelectedProject(project); setIsModalOpen(true); };
  const close = () => { setSelectedProject(null); setIsModalOpen(false); };

  return (
    <>
      <PageHeader titulo="Proyectos" descripcion="Lo que se muestra en la portada y en /proyectos." accion={<Button onClick={() => open(null)}>Crear proyecto</Button>} />

      {isLoading && <StatusBlock estado="cargando" />}
      {error && <StatusBlock estado="error" mensaje="No se pudieron cargar los proyectos." />}
      {!isLoading && !error && sorted.length === 0 && <StatusBlock estado="vacio" mensaje="Aún no hay proyectos. Crea el primero." />}

      {sorted.length > 0 && (
        <ul className="admin-lista">
          {sorted.map((p) => (
            <EntityRow
              key={p.id}
              titulo={p.title}
              meta={`/${p.slug} · prioridad ${p.priority}`}
              estados={[
                p.published ? { texto: "Publicado", tono: "senal" } : { texto: "Borrador", tono: "aviso" },
                ...(p.featured ? [{ texto: "Destacado" }] : []),
              ]}
              alEditar={() => open(p)}
            />
          ))}
        </ul>
      )}

      <ProjectFormModal isOpen={isModalOpen} selectedProject={selectedProject} onClose={close} sugerencias={sugerencias} />
    </>
  );
};
