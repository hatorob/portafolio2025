import { ApolloServerPluginLandingPageDisabled } from '@apollo/server/plugin/disabled';
import type { ApolloDriverConfig } from '@nestjs/apollo';
import type { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.schema.js';
import { formatGraphqlError } from './format-error.js';
import { maxRootFields } from './max-root-fields.js';

export function graphqlConfig(config: ConfigService<Env, true>): ApolloDriverConfig {
  return {
    // El prefijo global de Nest no se aplica solo al GraphQL.
    path: '/api/graphql',
    autoSchemaFile: true,
    sortSchema: true,
    // Los guards leen `req` de aquí (ver requestOf en auth/auth-user.ts).
    context: ({ req, res }: { req: unknown; res: unknown }) => ({ req, res }),
    // Los datos son públicos, pero no hace falta regalar el mapa del esquema en producción.
    introspection: config.get('NODE_ENV', { infer: true }) !== 'production',
    plugins: [ApolloServerPluginLandingPageDisabled()],
    validationRules: [maxRootFields()],
    formatError: formatGraphqlError,
  };
}
