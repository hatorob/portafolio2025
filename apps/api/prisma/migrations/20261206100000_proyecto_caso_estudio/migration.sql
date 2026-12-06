-- Caso de estudio del proyecto: todo opcional o con valor por defecto, así la versión anterior de la API sigue funcionando.
ALTER TABLE "project" ADD COLUMN "client" TEXT;
ALTER TABLE "project" ADD COLUMN "role" TEXT;
ALTER TABLE "project" ADD COLUMN "period_start" DATE;
ALTER TABLE "project" ADD COLUMN "period_end" DATE;
ALTER TABLE "project" ADD COLUMN "challenge" TEXT;
ALTER TABLE "project" ADD COLUMN "contributions" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "project" ADD COLUMN "results" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "project" ADD COLUMN "gallery" JSONB NOT NULL DEFAULT '[]';

-- Textos de la franja de contacto del detalle (registro único; los valores por defecto cubren la fila que ya existe).
ALTER TABLE "site_content" ADD COLUMN "project_cta_title" TEXT NOT NULL DEFAULT '¿Tienes un proyecto parecido? Hablemos.';
ALTER TABLE "site_content" ADD COLUMN "project_cta_text" TEXT NOT NULL DEFAULT 'Cuéntame qué necesitas y vemos cómo puedo ayudarte.';
ALTER TABLE "site_content" ADD COLUMN "project_cta_label" TEXT NOT NULL DEFAULT 'Hablemos';
