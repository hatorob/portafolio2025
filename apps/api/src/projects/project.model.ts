import { Field, GraphQLISODateTime, ID, InputType, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { PROJECT_SORT_FIELDS } from '@portafolio/shared';
import { enumOf, ProjectType, SortDirection } from '../graphql/enums.js';

// Las reglas de validación viven en los esquemas Zod de @portafolio/shared; estas clases solo describen el esquema GraphQL
// (project.spec.ts comprueba que los campos de ambos lados coincidan).

export const ProjectSortField = enumOf(PROJECT_SORT_FIELDS);
registerEnumType(ProjectSortField, { name: 'ProjectSortField' });

@ObjectType()
export class ProjectGalleryItem {
  @Field() imageKey!: string;
  @Field() alt!: string;
  @Field(() => String, { nullable: true }) caption?: string | null;
}

@InputType()
export class ProjectGalleryItemInput {
  @Field() imageKey!: string;
  @Field() alt!: string;
  @Field(() => String, { nullable: true }) caption?: string | null;
}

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
  @Field(() => String, { nullable: true }) client?: string | null;
  @Field(() => String, { nullable: true }) role?: string | null;
  /** AAAA-MM-DD */
  @Field(() => String, { nullable: true }) periodStart?: string | null;
  /** AAAA-MM-DD; vacío con periodStart = en curso. */
  @Field(() => String, { nullable: true }) periodEnd?: string | null;
  @Field(() => String, { nullable: true }) challenge?: string | null;
  @Field(() => [String]) contributions!: string[];
  @Field(() => [String]) results!: string[];
  @Field(() => [ProjectGalleryItem]) gallery!: ProjectGalleryItem[];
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
  @Field(() => String, { nullable: true }) client?: string | null;
  @Field(() => String, { nullable: true }) role?: string | null;
  @Field(() => String, { nullable: true }) periodStart?: string | null;
  @Field(() => String, { nullable: true }) periodEnd?: string | null;
  @Field(() => String, { nullable: true }) challenge?: string | null;
  @Field(() => [String], { nullable: true }) contributions?: string[];
  @Field(() => [String], { nullable: true }) results?: string[];
  @Field(() => [ProjectGalleryItemInput], { nullable: true }) gallery?: ProjectGalleryItemInput[];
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
  @Field(() => String, { nullable: true }) client?: string | null;
  @Field(() => String, { nullable: true }) role?: string | null;
  @Field(() => String, { nullable: true }) periodStart?: string | null;
  @Field(() => String, { nullable: true }) periodEnd?: string | null;
  @Field(() => String, { nullable: true }) challenge?: string | null;
  @Field(() => [String], { nullable: true }) contributions?: string[];
  @Field(() => [String], { nullable: true }) results?: string[];
  @Field(() => [ProjectGalleryItemInput], { nullable: true }) gallery?: ProjectGalleryItemInput[];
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
