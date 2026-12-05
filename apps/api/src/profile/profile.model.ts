import { Field, GraphQLISODateTime, ID, InputType, ObjectType } from '@nestjs/graphql';

// Solo describe el esquema GraphQL; la validación está en @portafolio/shared (ver project.model.ts).

@ObjectType()
export class MediaSocial {
  @Field(() => String, { nullable: true }) github?: string | null;
  @Field(() => String, { nullable: true }) linkedin?: string | null;
  @Field(() => String, { nullable: true }) portfolio?: string | null;
  @Field(() => String, { nullable: true }) facebook?: string | null;
  @Field(() => String, { nullable: true }) instagram?: string | null;
}

@InputType()
export class MediaSocialInput {
  @Field(() => String, { nullable: true }) github?: string;
  @Field(() => String, { nullable: true }) linkedin?: string;
  @Field(() => String, { nullable: true }) portfolio?: string;
  @Field(() => String, { nullable: true }) facebook?: string;
  @Field(() => String, { nullable: true }) instagram?: string;
}

@ObjectType()
export class Profile {
  @Field(() => ID) id!: string;
  @Field() fullName!: string;
  @Field() role!: string;
  @Field(() => String, { nullable: true }) bio?: string | null;
  @Field(() => String, { nullable: true }) photo?: string | null;
  @Field(() => String, { nullable: true }) avatarKey?: string | null;
  @Field(() => String, { nullable: true }) email?: string | null;
  @Field(() => MediaSocial, { nullable: true }) mediaSocial?: MediaSocial | null;
  @Field(() => String, { nullable: true }) location?: string | null;
  @Field(() => [String]) skills!: string[];
  @Field(() => String, { nullable: true }) cv?: string | null;
  @Field(() => GraphQLISODateTime) createdAt!: Date;
  @Field(() => GraphQLISODateTime) updatedAt!: Date;
}

@InputType()
export class CreateProfileInput {
  @Field() fullName!: string;
  @Field() role!: string;
  @Field(() => String, { nullable: true }) bio?: string | null;
  @Field(() => String, { nullable: true }) photo?: string | null;
  @Field(() => String, { nullable: true }) avatarKey?: string | null;
  @Field(() => String, { nullable: true }) email?: string | null;
  @Field(() => MediaSocialInput, { nullable: true }) mediaSocial?: MediaSocialInput | null;
  @Field(() => String, { nullable: true }) location?: string | null;
  @Field(() => [String], { nullable: true }) skills?: string[];
  @Field(() => String, { nullable: true }) cv?: string | null;
}

@InputType()
export class UpdateProfileInput {
  @Field({ nullable: true }) fullName?: string;
  @Field({ nullable: true }) role?: string;
  @Field(() => String, { nullable: true }) bio?: string | null;
  @Field(() => String, { nullable: true }) photo?: string | null;
  @Field(() => String, { nullable: true }) avatarKey?: string | null;
  @Field(() => String, { nullable: true }) email?: string | null;
  @Field(() => MediaSocialInput, { nullable: true }) mediaSocial?: MediaSocialInput | null;
  @Field(() => String, { nullable: true }) location?: string | null;
  @Field(() => [String], { nullable: true }) skills?: string[];
  @Field(() => String, { nullable: true }) cv?: string | null;
}
