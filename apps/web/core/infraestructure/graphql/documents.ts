import type { EntityConfig } from "./entities";

/** Campos que el servidor pone y que se piden siempre (no se envían nunca). */
export const SERVER_FIELDS = ["id", "createdAt", "updatedAt"] as const;

export const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export interface Documents {
  list: string;
  one: string;
  create: string;
  update: string;
  remove: string;
}

/** Los campos que se piden de cada entidad: los del input más los del servidor; los objetos con su subselección. */
export function selectionOf(config: EntityConfig<unknown>): string {
  return [...SERVER_FIELDS, ...config.inputFields].map((f) => (config.objectFields?.[f] ? `${f} { ${config.objectFields[f]!.join(" ")} }` : f)).join(" ");
}

/** Consultas y mutaciones de una entidad. Son texto plano: contract.test.ts las valida contra apps/api/schema.graphql. */
export function documentsFor(config: EntityConfig<unknown>): Documents {
  const { entity, plural } = config;
  const one = lowerFirst(entity);
  const fields = selectionOf(config);
  return {
    list: config.listOptionsType
      ? `query ${entity}List($options: ${config.listOptionsType}) { ${plural}(options: $options) { ${fields} } }`
      : `query ${entity}List { ${plural} { ${fields} } }`,
    one: `query ${entity}($id: ID!) { ${one}(id: $id) { ${fields} } }`,
    create: `mutation Create${entity}($input: Create${entity}Input!) { create${entity}(input: $input) { ${fields} } }`,
    update: `mutation Update${entity}($id: ID!, $input: Update${entity}Input!) { update${entity}(id: $id, input: $input) { ${fields} } }`,
    remove: `mutation Delete${entity}($id: ID!) { delete${entity}(id: $id) { id } }`,
  };
}
