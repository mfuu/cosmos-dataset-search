/// <reference types="vite/client" />

declare global {
  interface Window {
    CDS_API_URL?: string;
    CDS_CDN_URL?: string;
    CDS_SITE_TITLE?: string;
  }

  interface ImportMetaEnv {
    readonly VITE_SITE_TITLE?: string;
  }
}

export {};
