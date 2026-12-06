import { Field, GraphQLISODateTime, ID, InputType, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { EXPERIENCE_SORT_FIELDS } from '@portafolio/shared';
import { enumOf, SortDirection } from '../graphql/enums.js';

// Solo describe el esquema GraphQL; la validación está en @portafolio/shared (ver project.model.ts).
// Las fechas de trabajo son días sin hora: se envían y reciben como texto AAAA-MM-DD.

export const ExperienceSortField = enumOf(EXPERIENCE_SORT_FIELDS);
registerEnumType(ExperienceSortField, { name: 'ExperienceSortField' });

@ObjectType()
export class Experience {
  @Field(() => ID) id!: string;
  @Field() company!: string;
  @Field(() => String, { nullable: true }) companyDescription?: string | null;
  @Field() role!: string;
  @Field(() => String, { nullable: true }) area?: string | null;
  @Field(() => [String]) responsibilities!: string[];
  @Field(() => [String]) skills!: string[];
  @Field() dateInit!: string;
  @Field(() => String, { nullable: true }) dateEnd?: string | null;
  @Field() current!: boolean;
  @Field() showInTerminal!: boolean;
  @Field(() => String, { nullable: true }) terminalLabel?: string | null;
  @Field(() => GraphQLISODateTime) createdAt!: Date;
  @Field(() => GraphQLISODateTime) updatedAt!: Date;
}

@InputType()
export class CreateExperienceInput {
  @Field() company!: string;
  @Field(() => String, { nullable: true }) companyDescription?: string | null;
  @Field() role!: string;
  @Field(() => String, { nullable: true }) area?: string | null;
  @Field(() => [String], { nullable: true }) responsibilities?: string[];
  @Field(() => [String], { nullable: true }) skills?: string[];
  @Field() dateInit!: string;
  @Field(() => String, { nullable: true }) dateEnd?: string | null;
  @Field({ nullable: true }) current?: boolean;
  @Field({ nullable: true }) showInTerminal?: boolean;
  @Field(() => String, { nullable: true }) terminalLabel?: string | null;
}

@InputType()
export class UpdateExperienceInput {
  @Field({ nullable: true }) company?: string;
  @Field(() => String, { nullable: true }) companyDescription?: string | null;
  @Field({ nullable: true }) role?: string;
  @Field(() => String, { nullable: true }) area?: string | null;
  @Field(() => [String], { nullable: true }) responsibilities?: string[];
  @Field(() => [String], { nullable: true }) skills?: string[];
  @Field({ nullable: true }) dateInit?: string;
  @Field(() => String, { nullable: true }) dateEnd?: string | null;
  @Field({ nullable: true }) current?: boolean;
  @Field({ nullable: true }) showInTerminal?: boolean;
  @Field(() => String, { nullable: true }) terminalLabel?: string | null;
}

@InputType()
export class ExperienceFilter {
  @Field({ nullable: true }) current?: boolean;
}

@InputType()
export class ExperienceOrderBy {
  @Field(() => ExperienceSortField) field!: keyof typeof ExperienceSortField;
  @Field(() => SortDirection) direction!: keyof typeof SortDirection;
}

@InputType()
export class ExperienceListOptions {
  @Field(() => Int, { nullable: true }) limit?: number;
  @Field(() => Int, { nullable: true }) offset?: number;
  @Field(() => ExperienceFilter, { nullable: true }) filter?: ExperienceFilter;
  @Field(() => ExperienceOrderBy, { nullable: true }) orderBy?: ExperienceOrderBy;
}
