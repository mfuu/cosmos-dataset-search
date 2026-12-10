/// <reference types="vite/client" />

declare global {
  interface Window {
    CDS_API_URL?: string;
    CDS_CDN_URL?: string;
    CDS_SITE_TITLE?: string;
    CDS_SITE_BRAND?: string;
    CDS_WEIGHTED_QUERY_ENABLED?: boolean | string;
  }
}

export {};
