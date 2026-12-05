import type { StorageFolder, StorageService } from "../../domain/services/StorageService";

const placeholder = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="100%" height="100%" fill="#1d2b3a"/><text x="50%" y="50%" fill="#00c3ef" font-family="sans-serif" font-size="28" text-anchor="middle">imagen de ejemplo</text></svg>',
)}`;

/** Las subidas se guardan como URLs de blob (se pierden al recargar). */
export class MockStorageService implements StorageService {
  private blobs = new Map<string, string>();

  async upload(folder: StorageFolder, file: File) {
    const key = `${folder}/${crypto.randomUUID()}-${file.name}`;
    this.blobs.set(key, URL.createObjectURL(file));
    return key;
  }

  async getUrl(key: string) {
    const blob = this.blobs.get(key);
    if (blob) return blob;
    // "mock/x" apunta a public/x
    if (key.startsWith("mock/")) return encodeURI(`/${key.slice(5)}`);
    return placeholder;
  }

  async remove(key: string) {
    const blob = this.blobs.get(key);
    if (blob) URL.revokeObjectURL(blob);
    this.blobs.delete(key);
  }
}
