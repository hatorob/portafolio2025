export interface HeadInfo {
  title: string;
  description: string;
  /** URL absoluta de la imagen para compartir; sin ella se quita la etiqueta. */
  image?: string;
}

/** Crea o actualiza `<meta name|property=... content=...>`; con `content` vacío la quita. */
function setMeta(attr: "name" | "property", key: string, content: string | undefined): void {
  const selector = `meta[${attr}="${key}"]`;
  let tag = document.head.querySelector<HTMLMetaElement>(selector);
  if (!content) {
    tag?.remove();
    return;
  }
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
}

/** Título, descripción y Open Graph del documento. Lo ven buscadores y navegadores que ejecutan JavaScript. */
export function applyHead({ title, description, image }: HeadInfo): void {
  document.title = title;
  setMeta("name", "description", description);
  setMeta("property", "og:title", title);
  setMeta("property", "og:description", description);
  setMeta("property", "og:type", "website");
  setMeta("property", "og:image", image);
  setMeta("name", "twitter:card", image ? "summary_large_image" : "summary");
}
