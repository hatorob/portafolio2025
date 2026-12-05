import { BadRequestException, Controller, Delete, Get, HttpCode, Param, Post, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UPLOAD_FOLDERS, type UploadFolder } from '@portafolio/shared';
import type { Response } from 'express';
import { z } from 'zod';
import { Public, Roles } from '../auth/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { FilesService, MAX_PDF_BYTES } from './files.service.js';

const folderPipe = new ZodValidationPipe(z.enum(UPLOAD_FOLDERS));

@Controller('files')
export class FilesController {
  constructor(private readonly files: FilesService) {}

  /** Sube un archivo (campo `file`, multipart). Devuelve la clave que luego se guarda en el proyecto, blog o perfil. */
  @Roles('ADMIN')
  @Post(':folder')
  // En memoria y con tope: el límite de multer corta la subida (413) antes de acumular más; el tope por tipo lo aplica classifyUpload.
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_PDF_BYTES, files: 1, fields: 0 } }))
  async upload(@Param('folder', folderPipe) folder: UploadFolder, @UploadedFile() file?: { buffer: Buffer }): Promise<{ key: string }> {
    if (!file) throw new BadRequestException('Falta el archivo (campo "file")');
    return { key: await this.files.save(folder, file.buffer) };
  }

  /** Lectura pública. Los nombres son UUID imposibles de adivinar y se sirven con caché larga (nunca cambian). */
  @Public()
  @Get(':folder/:name')
  async read(@Param('folder', folderPipe) folder: UploadFolder, @Param('name') name: string, @Res() res: Response): Promise<void> {
    const key = this.files.keyOf(folder, name);
    await this.files.assertExists(key);
    res.sendFile(key, {
      root: this.files.storageRoot,
      dotfiles: 'deny',
      headers: {
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
        // Si por alguna razón un archivo se abre como documento, que no pueda cargar nada ni ejecutar scripts.
        'Content-Security-Policy': "default-src 'none'; sandbox",
        // helmet pone same-origin por defecto; la web puede estar en otro origen.
        'Cross-Origin-Resource-Policy': 'cross-origin',
      },
    });
  }

  @Roles('ADMIN')
  @Delete(':folder/:name')
  @HttpCode(204)
  async remove(@Param('folder', folderPipe) folder: UploadFolder, @Param('name') name: string): Promise<void> {
    await this.files.remove(this.files.keyOf(folder, name));
  }
}
