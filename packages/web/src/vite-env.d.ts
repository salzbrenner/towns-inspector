/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_ENVIRONMENT: 'alpha' | 'omega'
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
