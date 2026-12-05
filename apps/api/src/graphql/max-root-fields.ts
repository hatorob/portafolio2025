import { GraphQLError, type ValidationRule } from 'graphql';

export const MAX_ROOT_FIELDS = 10;

/**
 * El endpoint de lectura es público: sin esta regla, una sola petición podría pedir cientos de listas con alias.
 * (El esquema es plano, así que la profundidad no es un riesgo.)
 * shortcut: cuenta los campos de la raíz de la operación; un fragmento en la raíz cuenta como uno solo.
 */
export const maxRootFields =
  (max: number = MAX_ROOT_FIELDS): ValidationRule =>
  (context) => ({
    OperationDefinition(node) {
      if (node.selectionSet.selections.length > max) {
        context.reportError(new GraphQLError(`Demasiados campos en la consulta (máximo ${max})`, { nodes: [node] }));
      }
    },
  });
