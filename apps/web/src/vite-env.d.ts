/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Origen de datos: "mock" (datos de ejemplo en memoria) o "graphql" (la API real). */
  readonly VITE_DATA_SOURCE?: "mock" | "graphql";
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
