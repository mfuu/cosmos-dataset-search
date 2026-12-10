import i18n from './i18n';

const stripTrailingSlash = (value: string) => value.replace(/\/+$/, '');

export function apiBase(): string {
  // Injected at container start-up by entrypoint.sh (production). Never
  // hard-code a server address here: doing so defeats deployment config and
  // makes the browser issue cross-origin requests.
  if (window.CDS_API_URL) return stripTrailingSlash(window.CDS_API_URL);

  // Local dev: use the Vite proxy (/api -> backend), which is same-origin and
  // therefore never subject to CORS. The proxy target comes from VITE_API_TARGET.
  if (window.location.port === '5173') return '/api';

  // Production fallback: same-origin reverse proxy.
  return `${window.location.origin}/api`;
}

export function cdnBase(): string {
  return window.CDS_CDN_URL ? stripTrailingSlash(window.CDS_CDN_URL) : '';
}

export function weightedQueryEnabled(): boolean {
  const enabled = window.CDS_WEIGHTED_QUERY_ENABLED;
  if (enabled === true || enabled === 'true') return true;
  return import.meta.env.DEV;
}

export function siteTitle(): string {
  return window.CDS_SITE_TITLE?.trim() || i18n.t('app.title');
}

export function siteBrand(): string {
  return window.CDS_SITE_BRAND?.trim() || i18n.t('app.brand');
}

export function assetUrl(path: string): string {
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;
}
