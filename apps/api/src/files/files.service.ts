import { randomUUID } from 'node:crypto';
import { mkdir, stat, unlink, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { BadRequestException, Injectable, NotFoundException, PayloadTooLargeException, UnsupportedMediaTypeException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { type UploadFolder, storageKeySchema } from '@portafolio/shared';
import { fileTypeFromBuffer } from 'file-type';
import type { Env } from '../config/env.schema.js';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_PDF_BYTES = 10 * 1024 * 1024;

// Solo estos tipos, y se reconocen por los bytes del archivo: ni el nombre ni el Content-Type que manda el cliente cuentan.
// SVG y HTML quedan fuera a propósito (pueden llevar scripts).
const IMAGE_TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };

/** Extensión con la que se guarda el archivo, o el error HTTP que corresponde. El PDF (currículum) solo se admite en `profiles`. */
export async function classifyUpload(folder: UploadFolder, buffer: Buffer): Promise<string> {
  if (buffer.length === 0) throw new BadRequestException('El archivo está vacío');
  const mime = (await fileTypeFromBuffer(buffer))?.mime;
  const image = mime ? IMAGE_TYPES[mime] : undefined;
  if (image) {
    if (buffer.length > MAX_IMAGE_BYTES) throw new PayloadTooLargeException('La imagen supera 5 MB');
    return image;
  }
  if (mime === 'application/pdf' && folder === 'profiles') {
    if (buffer.length > MAX_PDF_BYTES) throw new PayloadTooLargeException('El PDF supera 10 MB');
    return 'pdf';
  }
  throw new UnsupportedMediaTypeException(folder === 'profiles' ? 'Solo se aceptan imágenes JPEG, PNG, WebP o GIF, o un PDF' : 'Solo se aceptan imágenes JPEG, PNG, WebP o GIF');
}

@Injectable()
export class FilesService {
  private readonly root: string;

  constructor(config: ConfigService<Env, true>) {
    this.root = resolve(config.get('STORAGE_DIR', { infer: true }));
  }

  /** Directorio del volumen, para servir archivos desde él. */
  get storageRoot(): string {
    return this.root;
  }

  async save(folder: UploadFolder, buffer: Buffer): Promise<string> {
    const ext = await classifyUpload(folder, buffer);
    const key = `${folder}/${randomUUID()}.${ext}`;
    await mkdir(resolve(this.root, folder), { recursive: true });
    // 'wx': nunca pisa un archivo existente.
    await writeFile(resolve(this.root, key), buffer, { flag: 'wx' });
    return key;
  }

  /**
   * Clave válida (`<carpeta>/<uuid>.<ext>`) o 404. La forma estricta de la clave es lo que impide salir del volumen
   * (`..`, rutas absolutas, subcarpetas): nada de lo que llega por URL se usa antes de pasar por aquí.
   */
  keyOf(folder: UploadFolder, name: string): string {
    const key = `${folder}/${name}`;
    if (!storageKeySchema(folder).safeParse(key).success) throw new NotFoundException('Archivo no encontrado');
    return key;
  }

  async assertExists(key: string): Promise<void> {
    try {
      if ((await stat(resolve(this.root, key))).isFile()) return;
    } catch {
      /* se trata igual que un archivo que no existe */
    }
    throw new NotFoundException('Archivo no encontrado');
  }

  async remove(key: string): Promise<void> {
    await this.assertExists(key);
    await unlink(resolve(this.root, key));
  }
}
