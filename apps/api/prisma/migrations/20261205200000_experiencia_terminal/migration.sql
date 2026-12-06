-- AlterTable: qué experiencias salen en la tarjeta de terminal de la portada y con qué texto.
ALTER TABLE "experience" ADD COLUMN "show_in_terminal" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "experience" ADD COLUMN "terminal_label" TEXT;
