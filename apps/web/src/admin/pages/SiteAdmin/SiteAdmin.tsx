import { useEffect, useId, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { ACCENTS, SITE_SECTION_KEYS, type SiteContent, type SiteSectionKey, type UpdateSiteContentInput } from "../../../../core/domain/entities";
import { Button, Check, Field, Input, StatusBlock, Textarea } from "../../../components/ui";
import { PageHeader } from "../../components/PageHeader";
import { FormError } from "../../components/FormError";
import { FileField } from "../../components/FileField";
import { useToast } from "../../components/toast-context";
import { useSiteContent } from "../../../hooks/site/useSiteContent";
import { useUpdateSiteContent } from "../../../hooks/site/useUpdateSiteContent";
import { storageService } from "../../../services/storage.service";
import { applyAccent } from "../../../lib/theme";
import "../../components/admin.scss";

type SiteForm = Omit<UpdateSiteContentInput, "ogImageKey">;

const TABS = [
  { id: "hero", nombre: "Portada" },
  { id: "cifras", nombre: "Cifras" },
  { id: "secciones", nombre: "Secciones" },
  { id: "contacto", nombre: "Contacto y pie" },
  { id: "seo", nombre: "SEO" },
  { id: "tema", nombre: "Tema" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const SECTION_NAMES: Record<SiteSectionKey, string> = {
  experience: "Experiencia",
  projects: "Proyectos",
  skills: "Habilidades",
  blog: "Blog",
  contact: "Contacto",
};

const ACCENT_NAMES: Record<(typeof ACCENTS)[number], string> = {
  "#2DD4F0": "Cian",
  "#3DDC97": "Verde",
  "#8B7CF6": "Violeta",
  "#F5B748": "Ámbar",
};

/** Campos de texto de una sección del sitio (los mismos para las cinco). */
function SectionFields({ k, register }: { k: SiteSectionKey; register: ReturnType<typeof useForm<SiteForm>>["register"] }) {
  const p = `sections.${k}` as const;
  return (
    <>
      <div className="admin-ancho">
        <Check etiqueta="Mostrar esta sección en el sitio" {...register(`${p}.visible`)} />
      </div>
      <Field etiqueta="Texto del menú"><Input {...register(`${p}.navLabel`)} /></Field>
      <Field etiqueta="Etiqueta superior" ayuda="La línea pequeña sobre el título."><Input {...register(`${p}.kicker`)} /></Field>
      <Field etiqueta="Título"><Input {...register(`${p}.title`)} /></Field>
      <Field etiqueta="Parte resaltada" ayuda="Debe estar dentro del título; se pinta con el color de acento. Vacío = ninguna."><Input {...register(`${p}.titleHighlight`)} /></Field>
      <div className="admin-ancho"><Field etiqueta="Subtítulo"><Textarea rows={2} {...register(`${p}.subtitle`)} /></Field></div>
    </>
  );
}

function SiteEditor({ site }: { site: SiteContent }) {
  const toast = useToast();
  const { mutate, isPending } = useUpdateSiteContent();
  const [tab, setTab] = useState<TabId>("hero");
  const [error, setError] = useState<unknown>(null);
  const [file, setFile] = useState<File | null>(null);
  const baseId = useId();

  const { register, handleSubmit, reset, control, watch, setValue, formState: { isDirty } } = useForm<SiteForm>({ defaultValues: site });
  const { fields: stats, append, remove } = useFieldArray({ control, name: "stats" as never });
  const accent = watch("accent");

  // Tras guardar, el formulario parte de lo que quedó guardado.
  useEffect(() => { reset(site); }, [site, reset]);

  const sucio = isDirty || !!file;
  useEffect(() => {
    if (!sucio) return;
    const aviso = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", aviso);
    return () => window.removeEventListener("beforeunload", aviso);
  }, [sucio]);

  const onSubmit = async (data: SiteForm) => {
    setError(null);
    const oldKey = site.ogImageKey ?? "";
    let ogImageKey = oldKey;
    try {
      if (file) ogImageKey = await storageService.uploadSiteImage(file);
    } catch (e) {
      setError(e);
      return;
    }
    mutate({ ...data, ogImageKey: ogImageKey || null }, {
      onError: (e) => {
        setError(e);
        if (file) void storageService.removeFileQuietly(ogImageKey);
      },
      onSuccess: async (saved) => {
        if (file && oldKey) await storageService.removeFileQuietly(oldKey);
        setFile(null);
        applyAccent(saved.accent);
        toast("Sitio guardado");
      },
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <div role="tablist" aria-label="Partes del sitio" className="admin-pestanas">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" id={`${baseId}-${t.id}-tab`} aria-selected={tab === t.id} aria-controls={`${baseId}-${t.id}`} className="admin-pestanas__pestana" onClick={() => setTab(t.id)}>
            {t.nombre}
          </button>
        ))}
      </div>

      {/* Todos los paneles se quedan montados (solo se ocultan): así no se pierde lo escrito al cambiar de pestaña. */}
      <section role="tabpanel" id={`${baseId}-hero`} aria-labelledby={`${baseId}-hero-tab`} hidden={tab !== "hero"} className="admin-seccion">
        <div className="admin-form__campos">
          <Field etiqueta="Etiqueta superior"><Input {...register("heroKicker")} /></Field>
          <Field etiqueta="Texto de disponibilidad" ayuda="Ej.: «Disponible para proyectos»."><Input {...register("heroAvailabilityLabel")} /></Field>
          <div className="admin-ancho"><Check etiqueta="Mostrar el indicador de disponibilidad" {...register("heroAvailable")} /></div>
          <Field etiqueta="Titular"><Input {...register("heroHeadline")} /></Field>
          <Field etiqueta="Parte resaltada del titular" ayuda="Debe estar dentro del titular."><Input {...register("heroHeadlineHighlight")} /></Field>
          <div className="admin-ancho"><Field etiqueta="Presentación"><Textarea rows={4} {...register("heroIntro")} /></Field></div>
          <Field etiqueta="Botón principal"><Input {...register("heroPrimaryCtaLabel")} /></Field>
          <Field etiqueta="Botón secundario"><Input {...register("heroSecondaryCtaLabel")} /></Field>
          <div className="admin-ancho"><Field etiqueta="Comando del terminal" ayuda="Lo que «escribe» el terminal de la portada."><Input {...register("terminalCommand")} /></Field></div>
        </div>
      </section>

      <section role="tabpanel" id={`${baseId}-cifras`} aria-labelledby={`${baseId}-cifras-tab`} hidden={tab !== "cifras"} className="admin-seccion">
        <div className="lista-editable">
          {stats.map((f, i) => (
            <div key={f.id} className="lista-editable__fila">
              <Input aria-label={`Cifra ${i + 1}: valor`} placeholder="+8" {...register(`stats.${i}.value`)} />
              <Input aria-label={`Cifra ${i + 1}: texto`} placeholder="años de experiencia" {...register(`stats.${i}.label`)} />
              <Button variante="fantasma" aria-label={`Quitar cifra ${i + 1}`} onClick={() => remove(i)}>Quitar</Button>
            </div>
          ))}
          <Button variante="secundario" onClick={() => append({ value: "", label: "" } as never)}>Añadir cifra</Button>
        </div>
      </section>

      <section role="tabpanel" id={`${baseId}-secciones`} aria-labelledby={`${baseId}-secciones-tab`} hidden={tab !== "secciones"}>
        {SITE_SECTION_KEYS.filter((k) => k !== "contact").map((k) => (
          <fieldset key={k} className="admin-seccion">
            <legend className="admin-seccion__titulo">{SECTION_NAMES[k]}</legend>
            <div className="admin-form__campos"><SectionFields k={k} register={register} /></div>
          </fieldset>
        ))}
      </section>

      <section role="tabpanel" id={`${baseId}-contacto`} aria-labelledby={`${baseId}-contacto-tab`} hidden={tab !== "contacto"} className="admin-seccion">
        <div className="admin-form__campos">
          <SectionFields k="contact" register={register} />
          <div className="admin-ancho"><Field etiqueta="Texto del pie de página"><Input {...register("footerText")} /></Field></div>
          <div className="admin-ancho"><Field etiqueta="Detalle de proyecto: título de la franja" ayuda="La invitación a contactar al final de cada proyecto."><Input {...register("projectCtaTitle")} /></Field></div>
          <div className="admin-ancho"><Field etiqueta="Detalle de proyecto: texto"><Textarea rows={2} {...register("projectCtaText")} /></Field></div>
          <Field etiqueta="Detalle de proyecto: botón"><Input {...register("projectCtaLabel")} /></Field>
        </div>
      </section>

      <section role="tabpanel" id={`${baseId}-seo`} aria-labelledby={`${baseId}-seo-tab`} hidden={tab !== "seo"} className="admin-seccion">
        <div className="admin-form__campos">
          <div className="admin-ancho"><Field etiqueta="Título de la página" ayuda="Lo que se ve en la pestaña del navegador y en Google."><Input {...register("seoTitle")} /></Field></div>
          <div className="admin-ancho"><Field etiqueta="Descripción" ayuda="Alrededor de 150 caracteres."><Textarea rows={3} {...register("seoDescription")} /></Field></div>
          <div className="admin-ancho">
            <Field etiqueta="Imagen para compartir" ayuda="La que se ve al compartir el enlace en redes. Recomendado 1200×630.">
              <FileField actual={site.ogImageKey} file={file} onFile={setFile} accept="image/*" />
            </Field>
          </div>
        </div>
      </section>

      <section role="tabpanel" id={`${baseId}-tema`} aria-labelledby={`${baseId}-tema-tab`} hidden={tab !== "tema"} className="admin-seccion">
        <fieldset className="admin-acentos">
          <legend className="admin-seccion__titulo">Color de acento</legend>
          {ACCENTS.map((c) => (
            <label key={c} className="admin-acentos__opcion">
              <input type="radio" name="accent" value={c} checked={accent === c} onChange={() => setValue("accent", c, { shouldDirty: true })} />
              <span className="admin-acentos__color" style={{ background: c }} aria-hidden="true" />
              {ACCENT_NAMES[c]}
            </label>
          ))}
        </fieldset>
      </section>

      <FormError error={error} />
      <div className="admin-form__pie">
        <Button type="submit" cargando={isPending}>{isPending ? "Guardando…" : "Guardar cambios"}</Button>
        {sucio && <span className="admin-form__aviso" role="status">Hay cambios sin guardar</span>}
      </div>
    </form>
  );
}

export const SiteAdmin = () => {
  const { data, isLoading, error, refetch } = useSiteContent();
  return (
    <>
      <PageHeader titulo="Sitio" descripcion="Los textos y ajustes de la página pública." />
      {isLoading && <StatusBlock estado="cargando" />}
      {error && <StatusBlock estado="error" alReintentar={() => void refetch()} />}
      {data && <SiteEditor site={data} />}
    </>
  );
};
