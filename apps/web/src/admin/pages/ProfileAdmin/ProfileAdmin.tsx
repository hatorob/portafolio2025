import type { Profile } from "../../../../core/domain/entities";
import { useState } from "react";
import { Button, StatusBlock } from "../../../components/ui";
import { PageHeader } from "../../components/PageHeader";
import { EntityRow } from "../../components/EntityRow";
import { useProfiles } from "../../../hooks/profiles/useProfiles";
import { ProfileFormModal } from "./ProfileFormModal";
import "../../components/admin.scss";

const ProfileAdmin = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null);
  const { data: profiles = [], isLoading, error } = useProfiles();

  const open = (profile: Profile | null) => { setSelectedProfile(profile); setIsModalOpen(true); };
  const close = () => { setSelectedProfile(null); setIsModalOpen(false); };

  return (
    <>
      <PageHeader
        titulo="Perfil"
        descripcion="Tus datos de contacto, foto, CV y redes."
        // Solo hay un perfil: crear solo se ofrece mientras no exista.
        accion={profiles.length === 0 && !isLoading ? <Button onClick={() => open(null)}>Crear perfil</Button> : undefined}
      />

      {isLoading && <StatusBlock estado="cargando" />}
      {error && <StatusBlock estado="error" mensaje="No se pudo cargar el perfil." />}
      {!isLoading && !error && profiles.length === 0 && <StatusBlock estado="vacio" mensaje="Aún no hay perfil. Créalo para mostrar tu contacto." />}

      {profiles.length > 0 && (
        <ul className="admin-lista">
          {profiles.map((p) => (
            <EntityRow key={p.id} titulo={p.fullName} meta={[p.role, p.email, p.location].filter(Boolean).join(" · ")} alEditar={() => open(p)} />
          ))}
        </ul>
      )}

      <ProfileFormModal isOpen={isModalOpen} selectedProfile={selectedProfile} onClose={close} />
    </>
  );
};

export default ProfileAdmin;
