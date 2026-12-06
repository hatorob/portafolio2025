import { useEffect } from "react";
import { applyHead } from "../../lib/head";
import { useStorageUrl } from "../storage/useStorageUrl";
import { useSiteContent } from "./useSiteContent";

/**
 * Título y descripción de la página. Sin argumentos usa los del sitio (Home); con `title` queda «Título · Sitio».
 * La imagen para compartir es la del sitio, en URL absoluta.
 */
export function usePageHead(page?: { title?: string; description?: string }) {
  const { data: site } = useSiteContent();
  const ogUrl = useStorageUrl(site?.ogImageKey);

  const siteTitle = site?.seoTitle;
  const title = page?.title ? (siteTitle ? `${page.title} · ${siteTitle}` : page.title) : siteTitle;
  const description = page?.description ?? site?.seoDescription;

  useEffect(() => {
    if (!title || !description) return;
    applyHead({ title, description, image: ogUrl ? new URL(ogUrl, window.location.origin).href : undefined });
  }, [title, description, ogUrl]);
}
