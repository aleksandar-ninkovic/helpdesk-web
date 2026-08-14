/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Port the API is served on, on the same host as the SPA. */
  readonly VITE_API_PORT?: string
  /** Full API origin. Overrides the per-tenant derivation; see src/lib/api.ts. */
  readonly VITE_API_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
