import { container } from "../../core/infraestructure/container";

// Fachada con los mismos nombres de siempre; la implementación sale del container.
export const storageService = {
  uploadProjectImage: (file: File) => container.storage.upload("projects", file),
  uploadProfileImage: (file: File) => container.storage.upload("profiles", file),
  uploadBlogImage: (file: File) => container.storage.upload("blogs", file),
  getFileUrl: (path: string) => container.storage.getUrl(path),
  removeFile: (path: string) => container.storage.remove(path),
};
