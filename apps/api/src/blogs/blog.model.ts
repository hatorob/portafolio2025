import { Field, GraphQLISODateTime, ID, InputType, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { BLOG_SORT_FIELDS } from '@portafolio/shared';
import { enumOf, SortDirection } from '../graphql/enums.js';

// Solo describe el esquema GraphQL; la validación está en @portafolio/shared (ver project.model.ts).

export const BlogSortField = enumOf(BLOG_SORT_FIELDS);
registerEnumType(BlogSortField, { name: 'BlogSortField' });

@ObjectType()
export class Blog {
  @Field(() => ID) id!: string;
  @Field() title!: string;
  @Field() slug!: string;
  @Field() shortDescription!: string;
  @Field() content!: string;
  @Field(() => String, { nullable: true }) coverImageKey?: string | null;
  @Field(() => [String]) skills!: string[];
  @Field() published!: boolean;
  @Field(() => GraphQLISODateTime, { nullable: true }) publishedAt?: Date | null;
  @Field(() => GraphQLISODateTime) createdAt!: Date;
  @Field(() => GraphQLISODateTime) updatedAt!: Date;
}

@InputType()
export class CreateBlogInput {
  @Field() title!: string;
  @Field() slug!: string;
  @Field() shortDescription!: string;
  @Field() content!: string;
  @Field(() => String, { nullable: true }) coverImageKey?: string | null;
  @Field(() => [String], { nullable: true }) skills?: string[];
  @Field({ nullable: true }) published?: boolean;
  @Field(() => String, { nullable: true }) publishedAt?: string | null;
}

@InputType()
export class UpdateBlogInput {
  @Field({ nullable: true }) title?: string;
  @Field({ nullable: true }) slug?: string;
  @Field({ nullable: true }) shortDescription?: string;
  @Field({ nullable: true }) content?: string;
  @Field(() => String, { nullable: true }) coverImageKey?: string | null;
  @Field(() => [String], { nullable: true }) skills?: string[];
  @Field({ nullable: true }) published?: boolean;
  @Field(() => String, { nullable: true }) publishedAt?: string | null;
}

@InputType()
export class BlogFilter {
  @Field({ nullable: true }) slug?: string;
  @Field(() => [String], { nullable: true }) skills?: string[];
  /** Solo el ADMIN puede pedir los no publicados. */
  @Field({ nullable: true }) published?: boolean;
  @Field({ nullable: true }) search?: string;
}

@InputType()
export class BlogOrderBy {
  @Field(() => BlogSortField) field!: keyof typeof BlogSortField;
  @Field(() => SortDirection) direction!: keyof typeof SortDirection;
}

@InputType()
export class BlogListOptions {
  @Field(() => Int, { nullable: true }) limit?: number;
  @Field(() => Int, { nullable: true }) offset?: number;
  @Field(() => BlogFilter, { nullable: true }) filter?: BlogFilter;
  @Field(() => BlogOrderBy, { nullable: true }) orderBy?: BlogOrderBy;
}
