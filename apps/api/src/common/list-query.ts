import { DEFAULT_LIMIT, type SortDirection } from '@portafolio/shared';

type ListOptions = { limit?: number | null; offset?: number | null; orderBy?: { field: string; direction: SortDirection } | null };

/**
 * Orden, límite y salto para Prisma: se resuelven en la base de datos, no en el navegador.
 * - Los nulos van al final en los campos que admiten nulos (Prisma solo acepta `nulls` en esos).
 * - El id desempata, para que la paginación con `offset` no repita ni se salte filas.
 * - El límite máximo (100) ya lo valida el esquema Zod; sin límite se usa DEFAULT_LIMIT.
 */
export function pageArgs<Order>(options: ListOptions | null | undefined, nullableFields: readonly string[]): { orderBy: Order[]; take: number; skip: number } {
  const order = options?.orderBy;
  const primary = order
    ? { [order.field]: nullableFields.includes(order.field) ? { sort: order.direction, nulls: 'last' } : order.direction }
    : { createdAt: 'desc' };
  return { orderBy: [primary, { id: 'asc' }] as Order[], take: options?.limit ?? DEFAULT_LIMIT, skip: options?.offset ?? 0 };
}
