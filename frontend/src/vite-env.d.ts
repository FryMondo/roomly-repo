/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DATA_SOURCE?: string;
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_APP_TIMEZONE?: string;
  readonly VITE_ENABLE_DEV_TOOLBAR?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
