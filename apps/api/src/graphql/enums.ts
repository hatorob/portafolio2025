import { registerEnumType } from '@nestjs/graphql';

// Enums de GraphQL. Los valores son los mismos textos que validan los esquemas Zod de @portafolio/shared.

export const SortDirection = { asc: 'asc', desc: 'desc' } as const;
registerEnumType(SortDirection, { name: 'SortDirection' });

export const ProjectType = { PROFESSIONAL: 'PROFESSIONAL', ACADEMIC: 'ACADEMIC' } as const;
registerEnumType(ProjectType, { name: 'ProjectType' });

/** { a: 'a', b: 'b' } a partir de una lista, para registrar los campos de orden como enum. */
export const enumOf = <T extends string>(values: readonly T[]) => Object.fromEntries(values.map((v) => [v, v])) as { [K in T]: K };
