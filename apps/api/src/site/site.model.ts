import { Field, GraphQLISODateTime, Int, InputType, ObjectType } from '@nestjs/graphql';
import type { ACCENTS } from '@portafolio/shared';

// Las reglas de validación viven en updateSiteContentSchema (@portafolio/shared); estas clases solo describen el esquema GraphQL.

@ObjectType()
export class SiteStat {
  @Field() value!: string;
  @Field() label!: string;
}

@ObjectType()
export class SiteSection {
  @Field() visible!: boolean;
  @Field() navLabel!: string;
  @Field() kicker!: string;
  @Field() title!: string;
  @Field() titleHighlight!: string;
  @Field() subtitle!: string;
}

@ObjectType()
export class SiteSections {
  @Field(() => SiteSection) experience!: SiteSection;
  @Field(() => SiteSection) projects!: SiteSection;
  @Field(() => SiteSection) skills!: SiteSection;
  @Field(() => SiteSection) blog!: SiteSection;
  @Field(() => SiteSection) contact!: SiteSection;
}

/** Registro único con los textos y ajustes del sitio público. */
@ObjectType()
export class SiteContent {
  @Field(() => Int) id!: number;
  @Field() heroKicker!: string;
  @Field() heroAvailable!: boolean;
  @Field() heroAvailabilityLabel!: string;
  @Field() heroHeadline!: string;
  @Field() heroHeadlineHighlight!: string;
  @Field() heroIntro!: string;
  @Field() heroPrimaryCtaLabel!: string;
  @Field() heroSecondaryCtaLabel!: string;
  @Field() terminalCommand!: string;
  @Field(() => [SiteStat]) stats!: SiteStat[];
  @Field(() => SiteSections) sections!: SiteSections;
  @Field() footerText!: string;
  @Field() projectCtaTitle!: string;
  @Field() projectCtaText!: string;
  @Field() projectCtaLabel!: string;
  @Field() seoTitle!: string;
  @Field() seoDescription!: string;
  @Field(() => String, { nullable: true }) ogImageKey?: string | null;
  @Field() accent!: string;
  @Field(() => GraphQLISODateTime) createdAt!: Date;
  @Field(() => GraphQLISODateTime) updatedAt!: Date;
}

@InputType()
export class SiteStatInput {
  @Field() value!: string;
  @Field() label!: string;
}

@InputType()
export class SiteSectionInput {
  @Field() visible!: boolean;
  @Field() navLabel!: string;
  @Field() kicker!: string;
  @Field() title!: string;
  @Field() titleHighlight!: string;
  @Field() subtitle!: string;
}

@InputType()
export class SiteSectionsInput {
  @Field(() => SiteSectionInput) experience!: SiteSectionInput;
  @Field(() => SiteSectionInput) projects!: SiteSectionInput;
  @Field(() => SiteSectionInput) skills!: SiteSectionInput;
  @Field(() => SiteSectionInput) blog!: SiteSectionInput;
  @Field(() => SiteSectionInput) contact!: SiteSectionInput;
}

/** Edición parcial: lo que no se envía no cambia. `stats` y `sections` se reemplazan completos; `ogImageKey: null` quita la imagen. */
@InputType()
export class UpdateSiteContentInput {
  @Field({ nullable: true }) heroKicker?: string;
  @Field({ nullable: true }) heroAvailable?: boolean;
  @Field({ nullable: true }) heroAvailabilityLabel?: string;
  @Field({ nullable: true }) heroHeadline?: string;
  @Field({ nullable: true }) heroHeadlineHighlight?: string;
  @Field({ nullable: true }) heroIntro?: string;
  @Field({ nullable: true }) heroPrimaryCtaLabel?: string;
  @Field({ nullable: true }) heroSecondaryCtaLabel?: string;
  @Field({ nullable: true }) terminalCommand?: string;
  @Field(() => [SiteStatInput], { nullable: true }) stats?: SiteStatInput[];
  @Field(() => SiteSectionsInput, { nullable: true }) sections?: SiteSectionsInput;
  @Field({ nullable: true }) footerText?: string;
  @Field({ nullable: true }) projectCtaTitle?: string;
  @Field({ nullable: true }) projectCtaText?: string;
  @Field({ nullable: true }) projectCtaLabel?: string;
  @Field({ nullable: true }) seoTitle?: string;
  @Field({ nullable: true }) seoDescription?: string;
  @Field(() => String, { nullable: true }) ogImageKey?: string | null;
  @Field(() => String, { nullable: true }) accent?: (typeof ACCENTS)[number];
}
