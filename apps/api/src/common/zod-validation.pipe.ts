import type { PipeTransform } from '@nestjs/common';
import type { z } from 'zod';

/** Valida con un esquema de @portafolio/shared: @Body(new ZodValidationPipe(createXSchema)). El ZodError lo traduce el filtro global. */
export class ZodValidationPipe<T extends z.ZodType> implements PipeTransform<unknown, z.infer<T>> {
  constructor(private readonly schema: T) {}

  transform(value: unknown): z.infer<T> {
    return this.schema.parse(value);
  }
}
