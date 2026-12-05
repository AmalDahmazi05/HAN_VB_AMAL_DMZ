/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />
declare module '@fontsource/*';
declare module '@fontsource-variable/*';

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_SITE_URL?: string;
}
