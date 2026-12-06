import type { Experience } from "../../../../core/domain/entities";
import { useMemo, useState } from "react";
import { Button, StatusBlock } from "../../../components/ui";
import { PageHeader } from "../../components/PageHeader";
import { EntityRow } from "../../components/EntityRow";
import { useExperiences } from "../../../hooks/experiences/useExperiences";
import { formatDateRange } from "../../../utils/formateDateRange";
import { ExperienceFormModal } from "./ExperiencesFormModal";
import "../../components/admin.scss";

export const ExperiencesAdmin = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedExperience, setSelectedExperience] = useState<Experience | null>(null);
  const { data: experiences = [], isLoading, error } = useExperiences();

  const sorted = useMemo(
    () =>
      [...experiences].sort((a, b) => {
        if (a.current !== b.current) return a.current ? -1 : 1;
        return new Date(b.dateEnd || b.dateInit).getTime() - new Date(a.dateEnd || a.dateInit).getTime();
      }),
    [experiences],
  );
  const sugerencias = useMemo(() => [...new Set(experiences.flatMap((e) => e.skills))].sort(), [experiences]);

  const open = (experience: Experience | null) => { setSelectedExperience(experience); setIsModalOpen(true); };
  const close = () => { setSelectedExperience(null); setIsModalOpen(false); };

  return (
    <>
      <PageHeader titulo="Experiencia" descripcion="Los pasos de «Del cable al código», de la más reciente a la más antigua." accion={<Button onClick={() => open(null)}>Crear experiencia</Button>} />

      {isLoading && <StatusBlock estado="cargando" />}
      {error && <StatusBlock estado="error" mensaje="No se pudieron cargar las experiencias." />}
      {!isLoading && !error && sorted.length === 0 && <StatusBlock estado="vacio" mensaje="Aún no hay experiencias. Crea la primera." />}

      {sorted.length > 0 && (
        <ul className="admin-lista">
          {sorted.map((e) => (
            <EntityRow
              key={e.id}
              titulo={`${e.role} · ${e.company}`}
              meta={formatDateRange(e.dateInit, e.dateEnd)}
              estados={[...(e.current ? [{ texto: "Actual", tono: "senal" as const }] : []), ...(e.showInTerminal ? [{ texto: "En terminal" }] : [])]}
              alEditar={() => open(e)}
            />
          ))}
        </ul>
      )}

      <ExperienceFormModal isOpen={isModalOpen} selectedExperience={selectedExperience} onClose={close} sugerencias={sugerencias} />
    </>
  );
};
