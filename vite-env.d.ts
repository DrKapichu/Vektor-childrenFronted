interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string;
  readonly VITE_API_DEFAULT_USER: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}