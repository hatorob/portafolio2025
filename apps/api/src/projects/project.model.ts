import { Field, GraphQLISODateTime, ID, InputType, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { PROJECT_SORT_FIELDS } from '@portafolio/shared';
import { enumOf, ProjectType, SortDirection } from '../graphql/enums.js';

// Las reglas de validación viven en los esquemas Zod de @portafolio/shared; estas clases solo describen el esquema GraphQL
// (project.spec.ts comprueba que los campos de ambos lados coincidan).

export const ProjectSortField = enumOf(PROJECT_SORT_FIELDS);
registerEnumType(ProjectSortField, { name: 'ProjectSortField' });

@ObjectType()
export class Project {
  @Field(() => ID) id!: string;
  @Field() title!: string;
  @Field() slug!: string;
  @Field() shortDescription!: string;
  @Field(() => String, { nullable: true }) imageKey?: string | null;
  @Field(() => String, { nullable: true }) demoUrl?: string | null;
  @Field(() => String, { nullable: true }) repoUrl?: string | null;
  @Field(() => [String]) skills!: string[];
  @Field() featured!: boolean;
  @Field() published!: boolean;
  @Field(() => GraphQLISODateTime, { nullable: true }) publishedAt?: Date | null;
  @Field(() => ProjectType, { nullable: true }) type?: keyof typeof ProjectType | null;
  @Field(() => Int) priority!: number;
  @Field(() => String, { nullable: true }) impact?: string | null;
  /** Solo lo ve el ADMIN. */
  @Field(() => String, { nullable: true }) adminEmail?: string | null;
  @Field(() => GraphQLISODateTime) createdAt!: Date;
  @Field(() => GraphQLISODateTime) updatedAt!: Date;
}

@InputType()
export class CreateProjectInput {
  @Field() title!: string;
  @Field() slug!: string;
  @Field() shortDescription!: string;
  @Field(() => String, { nullable: true }) imageKey?: string | null;
  @Field(() => String, { nullable: true }) demoUrl?: string | null;
  @Field(() => String, { nullable: true }) repoUrl?: string | null;
  @Field(() => [String], { nullable: true }) skills?: string[];
  @Field({ nullable: true }) featured?: boolean;
  @Field({ nullable: true }) published?: boolean;
  @Field(() => String, { nullable: true }) publishedAt?: string | null;
  @Field(() => ProjectType, { nullable: true }) type?: keyof typeof ProjectType | null;
  @Field(() => Int, { nullable: true }) priority?: number;
  @Field(() => String, { nullable: true }) impact?: string | null;
  @Field(() => String, { nullable: true }) adminEmail?: string | null;
}

/** Edición parcial: lo que no se envía no cambia; enviar null borra los campos que admiten nulo. */
@InputType()
export class UpdateProjectInput {
  @Field({ nullable: true }) title?: string;
  @Field({ nullable: true }) slug?: string;
  @Field({ nullable: true }) shortDescription?: string;
  @Field(() => String, { nullable: true }) imageKey?: string | null;
  @Field(() => String, { nullable: true }) demoUrl?: string | null;
  @Field(() => String, { nullable: true }) repoUrl?: string | null;
  @Field(() => [String], { nullable: true }) skills?: string[];
  @Field({ nullable: true }) featured?: boolean;
  @Field({ nullable: true }) published?: boolean;
  @Field(() => String, { nullable: true }) publishedAt?: string | null;
  @Field(() => ProjectType, { nullable: true }) type?: keyof typeof ProjectType | null;
  @Field(() => Int, { nullable: true }) priority?: number;
  @Field(() => String, { nullable: true }) impact?: string | null;
  @Field(() => String, { nullable: true }) adminEmail?: string | null;
}

@InputType()
export class ProjectFilter {
  @Field(() => ProjectType, { nullable: true }) type?: keyof typeof ProjectType;
  /** Al menos una de estas tecnologías. */
  @Field(() => [String], { nullable: true }) skills?: string[];
  @Field({ nullable: true }) slug?: string;
  @Field({ nullable: true }) featured?: boolean;
  /** Solo el ADMIN puede pedir los no publicados; para el resto siempre se aplica published = true. */
  @Field({ nullable: true }) published?: boolean;
  /** Texto contenido en el título, sin distinguir mayúsculas. */
  @Field({ nullable: true }) search?: string;
}

@InputType()
export class ProjectOrderBy {
  @Field(() => ProjectSortField) field!: keyof typeof ProjectSortField;
  @Field(() => SortDirection) direction!: keyof typeof SortDirection;
}

@InputType()
export class ProjectListOptions {
  @Field(() => Int, { nullable: true }) limit?: number;
  @Field(() => Int, { nullable: true }) offset?: number;
  @Field(() => ProjectFilter, { nullable: true }) filter?: ProjectFilter;
  @Field(() => ProjectOrderBy, { nullable: true }) orderBy?: ProjectOrderBy;
}
