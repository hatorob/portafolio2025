-- AlterTable
ALTER TABLE "project" ADD COLUMN "impact" TEXT;

-- CreateTable
CREATE TABLE "site_content" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "hero_kicker" TEXT NOT NULL,
    "hero_available" BOOLEAN NOT NULL,
    "hero_availability_label" TEXT NOT NULL,
    "hero_headline" TEXT NOT NULL,
    "hero_headline_highlight" TEXT NOT NULL,
    "hero_intro" TEXT NOT NULL,
    "hero_primary_cta_label" TEXT NOT NULL,
    "hero_secondary_cta_label" TEXT NOT NULL,
    "terminal_command" TEXT NOT NULL,
    "stats" JSONB NOT NULL,
    "sections" JSONB NOT NULL,
    "footer_text" TEXT NOT NULL,
    "seo_title" TEXT NOT NULL,
    "seo_description" TEXT NOT NULL,
    "og_image_key" TEXT,
    "accent" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "site_content_pkey" PRIMARY KEY ("id"),
    -- Registro único: la base impide una segunda fila.
    CONSTRAINT "site_content_singleton" CHECK ("id" = 1)
);

-- CreateTable
CREATE TABLE "skill_group" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "items" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "skill_group_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "skill_group_order_idx" ON "skill_group"("order");
