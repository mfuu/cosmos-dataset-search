import i18n from '../i18n';
import { apiBase } from '../config';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function describeError(response: Response): Promise<string> {
  try {
    const body = await response.json();
    const detail: unknown = body?.detail ?? body;
    return typeof detail === 'string' ? detail : JSON.stringify(detail);
  } catch {
    return (await response.text().catch(() => '')) || response.statusText;
  }
}

export async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${apiBase()}${path}`;
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
    });
  } catch (err) {
    throw new ApiError(
      i18n.t('errors.apiUnreachable', { url, message: (err as Error).message }),
      0,
    );
  }
  if (!response.ok) {
    throw new ApiError(
      i18n.t('errors.apiStatus', {
        status: response.status,
        detail: await describeError(response),
      }),
      response.status,
    );
  }
  return (await response.json()) as T;
}

export function postJson<T>(path: string, body: unknown): Promise<T> {
  return requestJson<T>(path, { method: 'POST', body: JSON.stringify(body) });
}
