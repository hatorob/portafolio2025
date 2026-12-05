export type StorageFolder = "projects" | "profiles" | "blogs" | "site";

export interface StorageService {
  /** Sube un archivo y devuelve su clave (ruta relativa). */
  upload(folder: StorageFolder, file: File): Promise<string>;
  /** URL pública para mostrar el archivo. */
  getUrl(key: string): Promise<string>;
  remove(key: string): Promise<void>;
}
