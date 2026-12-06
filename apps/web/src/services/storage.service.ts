import { container } from "../../core/infraestructure/container";

// Fachada con los mismos nombres de siempre; la implementación sale del container.
export const storageService = {
  uploadProjectImage: (file: File) => container.storage.upload("projects", file),
  uploadProfileImage: (file: File) => container.storage.upload("profiles", file),
  uploadBlogImage: (file: File) => container.storage.upload("blogs", file),
  uploadSiteImage: (file: File) => container.storage.upload("site", file),
  getFileUrl: (path: string) => container.storage.getUrl(path),
  removeFile: (path: string) => container.storage.remove(path),
  /** Limpieza de archivos que ya no se usan: si falla, el usuario no puede hacer nada, así que no debe bloquear ni romper el guardado. */
  removeFileQuietly: async (path: string) => {
    try {
      await container.storage.remove(path);
    } catch (error) {
      console.warn("No se pudo borrar el archivo", path, error);
    }
  },
};
