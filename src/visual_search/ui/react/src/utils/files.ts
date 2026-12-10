import i18n from '@/i18n';

export function readAsDataURI(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error(i18n.t('errors.fileReadFailed')));
    reader.readAsDataURL(file);
  });
}

/**
 * Parse an embedding file into a flat number vector.
 * Accepts a JSON array, or one line of comma/space/tab separated floats.
 */
export async function readEmbedding(file: File): Promise<number[]> {
  const trimmed = (await file.text()).trim();
  if (trimmed.startsWith('[')) {
    const parsed: unknown = JSON.parse(trimmed);
    if (Array.isArray(parsed)) return parsed.map(Number);
  }
  const values = trimmed
    .split(/\r?\n/)[0]
    .split(/[,\s]+/)
    .filter(Boolean)
    .map(Number);
  if (!values.length || values.some((v) => !Number.isFinite(v))) {
    throw new Error(i18n.t('errors.badEmbedding'));
  }
  return values;
}

/** Trigger a browser download of an in-memory Blob. */
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function getFileNameFromUrl(url: string) {
  try {
    const path = new URL(url, window.location.origin).pathname;
    return decodeURIComponent(path.split('/').pop() || url);
  } catch {
    return url;
  }
}
