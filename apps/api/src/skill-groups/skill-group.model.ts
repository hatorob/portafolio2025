import { Field, GraphQLISODateTime, ID, InputType, Int, ObjectType } from '@nestjs/graphql';

// Las reglas de validación viven en los esquemas Zod de @portafolio/shared; estas clases solo describen el esquema GraphQL.

@ObjectType()
export class SkillGroup {
  @Field(() => ID) id!: string;
  @Field() name!: string;
  @Field(() => Int) order!: number;
  @Field(() => [String]) items!: string[];
  @Field(() => GraphQLISODateTime) createdAt!: Date;
  @Field(() => GraphQLISODateTime) updatedAt!: Date;
}

@InputType()
export class CreateSkillGroupInput {
  @Field() name!: string;
  @Field(() => Int, { nullable: true }) order?: number;
  @Field(() => [String], { nullable: true }) items?: string[];
}

/** Edición parcial: lo que no se envía no cambia. */
@InputType()
export class UpdateSkillGroupInput {
  @Field({ nullable: true }) name?: string;
  @Field(() => Int, { nullable: true }) order?: number;
  @Field(() => [String], { nullable: true }) items?: string[];
}
