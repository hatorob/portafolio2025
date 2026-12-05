import type { Profile } from "../../../../core/domain/entities";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Field, Input, Textarea } from "../../../components/ui";
import { FormDialog } from "../../components/FormDialog";
import { FileField } from "../../components/FileField";
import { useToast } from "../../components/toast-context";
import { useCreateProfile } from "../../../hooks/profiles/useCreateProfile";
import { useUpdateProfile } from "../../../hooks/profiles/useUpdateProfile";
import { useDeleteProfile } from "../../../hooks/profiles/useDeleteProfile";
import { storageService } from "../../../services/storage.service";

type ProfileForm = {
  fullName: string;
  role: string;
  bio: string;
  email: string;
  location: string;
  github: string;
  linkedin: string;
  portfolio: string;
  facebook: string;
  instagram: string;
};

type Props = {
  isOpen: boolean;
  selectedProfile: Profile | null;
  onClose: () => void;
};

const emptyForm = (p: Profile | null): ProfileForm => ({
  fullName: p?.fullName ?? "",
  role: p?.role ?? "",
  bio: p?.bio ?? "",
  email: p?.email ?? "",
  location: p?.location ?? "",
  github: p?.mediaSocial?.github ?? "",
  linkedin: p?.mediaSocial?.linkedin ?? "",
  portfolio: p?.mediaSocial?.portfolio ?? "",
  facebook: p?.mediaSocial?.facebook ?? "",
  instagram: p?.mediaSocial?.instagram ?? "",
});

export const ProfileFormModal = ({ isOpen, selectedProfile, onClose }: Props) => {
  const toast = useToast();
  const { mutate: createProfile, isPending: isCreating } = useCreateProfile();
  const { mutate: updateProfile, isPending: isUpdating } = useUpdateProfile();
  const { mutate: deleteProfile, isPending: isDeleting } = useDeleteProfile();

  const { register, handleSubmit, reset, formState: { errors, isDirty } } = useForm<ProfileForm>();
  const [error, setError] = useState<unknown>(null);
  const [avatar, setAvatar] = useState<File | null>(null);
  const [cv, setCv] = useState<File | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setAvatar(null);
    setCv(null);
    reset(emptyForm(selectedProfile));
  }, [isOpen, selectedProfile, reset]);

  const finish = (mensaje: string) => { toast(mensaje); onClose(); };

  const onSubmit = async (data: ProfileForm) => {
    setError(null);
    const oldAvatar = selectedProfile?.avatarKey || "";
    const oldCv = selectedProfile?.cv || "";
    let avatarKey = oldAvatar;
    let cvKey = oldCv;
    const uploaded: string[] = [];
    try {
      if (avatar) { avatarKey = await storageService.uploadProfileImage(avatar); uploaded.push(avatarKey); }
      if (cv) { cvKey = await storageService.uploadProfileImage(cv); uploaded.push(cvKey); }
    } catch (e) {
      setError(e);
      uploaded.forEach((key) => void storageService.removeFileQuietly(key));
      return;
    }

    const payload = {
      fullName: data.fullName,
      role: data.role,
      bio: data.bio || "",
      avatarKey,
      photo: avatarKey,
      email: data.email || "",
      location: data.location || "",
      // Las habilidades del sitio ya no se editan aquí (están en «Habilidades»); se conserva lo guardado.
      skills: selectedProfile?.skills ?? [],
      cv: cvKey,
      mediaSocial: {
        github: data.github || "",
        linkedin: data.linkedin || "",
        portfolio: data.portfolio || "",
        facebook: data.facebook || "",
        instagram: data.instagram || "",
      },
    };

    // Si no se pudo guardar, lo recién subido quedaría huérfano en el servidor.
    const onError = (e: unknown) => {
      setError(e);
      uploaded.forEach((key) => void storageService.removeFileQuietly(key));
    };

    if (selectedProfile) {
      updateProfile({ id: selectedProfile.id, payload }, {
        onError,
        onSuccess: async () => {
          if (avatar && oldAvatar) await storageService.removeFileQuietly(oldAvatar);
          if (cv && oldCv) await storageService.removeFileQuietly(oldCv);
          finish("Perfil guardado");
        },
      });
      return;
    }
    createProfile(payload, { onSuccess: () => finish("Perfil creado"), onError });
  };

  const handleDelete = () => {
    if (!selectedProfile) return;
    deleteProfile(selectedProfile.id, {
      onError: setError,
      onSuccess: async () => {
        if (selectedProfile.avatarKey) await storageService.removeFileQuietly(selectedProfile.avatarKey);
        if (selectedProfile.cv) await storageService.removeFileQuietly(selectedProfile.cv);
        finish("Perfil eliminado");
      },
    });
  };

  return (
    <FormDialog
      abierto={isOpen}
      titulo={selectedProfile ? "Editar perfil" : "Crear perfil"}
      alCerrar={onClose}
      alEnviar={handleSubmit(onSubmit)}
      sucio={isDirty || !!avatar || !!cv}
      guardando={isCreating || isUpdating}
      error={error}
      alEliminar={selectedProfile ? handleDelete : undefined}
      eliminando={isDeleting}
      queEliminar={selectedProfile ? "tu perfil" : undefined}
    >
      <Field etiqueta="Nombre completo" requerido error={errors.fullName && "Escribe tu nombre"}>
        <Input {...register("fullName", { required: true })} />
      </Field>
      <Field etiqueta="Rol" requerido error={errors.role && "Escribe tu rol"}>
        <Input {...register("role", { required: true })} />
      </Field>
      <Field etiqueta="Correo" ayuda="Es el que se muestra en «Contacto» y se copia con el botón.">
        <Input type="email" {...register("email")} />
      </Field>
      <Field etiqueta="Ubicación">
        <Input {...register("location")} />
      </Field>
      <div className="admin-ancho">
        <Field etiqueta="Bio">
          <Textarea rows={5} {...register("bio")} />
        </Field>
      </div>
      <div className="admin-ancho">
        <Field etiqueta="Foto" ayuda="Si eliges una nueva, reemplaza a la actual al guardar.">
          <FileField actual={selectedProfile?.avatarKey} file={avatar} onFile={setAvatar} accept="image/*" />
        </Field>
      </div>
      <div className="admin-ancho">
        <Field etiqueta="CV (PDF)" ayuda="Si subes uno nuevo, reemplaza al actual al guardar.">
          <FileField tipo="pdf" actual={selectedProfile?.cv} file={cv} onFile={setCv} accept="application/pdf" />
        </Field>
      </div>
      <Field etiqueta="GitHub (URL)"><Input type="url" {...register("github")} /></Field>
      <Field etiqueta="LinkedIn (URL)"><Input type="url" {...register("linkedin")} /></Field>
      <Field etiqueta="Portafolio (URL)"><Input type="url" {...register("portfolio")} /></Field>
      <Field etiqueta="Facebook (URL)"><Input type="url" {...register("facebook")} /></Field>
      <Field etiqueta="Instagram (URL)"><Input type="url" {...register("instagram")} /></Field>
    </FormDialog>
  );
};
