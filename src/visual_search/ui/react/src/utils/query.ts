import i18n from '@/i18n';
import { readAsDataURI, readEmbedding } from '@/utils/files';
import type { QueryPayload, SearchForm, WeightedQuery } from '@/types';

function parseJsonObject(value: string, label: string): Record<string, unknown> {
  if (!value.trim()) return {};
  const parsed: unknown = JSON.parse(value);
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error(i18n.t('errors.badJsonObject', { name: label }));
  }
  return parsed as Record<string, unknown>;
}

export function parseFilters(form: SearchForm): Record<string, unknown> {
  return parseJsonObject(form.metadataFilter, i18n.t('query.metadataFilters'));
}

function buildWeightedQueries(form: SearchForm): WeightedQuery[] {
  const fields = [
    [form.scene, 1],
    [form.object, 1],
    [form.action, 1],
    [form.activity, 1],
    [form.details, 1],
  ] as const;

  const queries: WeightedQuery[] = [];
  for (const [value, weight] of fields) {
    const text = value.trim();
    if (text) queries.push({ text, weight });
  }

  if (!queries.length) {
    throw new Error(i18n.t('errors.needWeightedQueries'));
  }

  return queries;
}

export async function buildQuery(form: SearchForm): Promise<QueryPayload> {
  switch (form.mode) {
    case 'weighted': {
      return buildWeightedQueries(form);
    }
    case 'text': {
      if (!form.text.trim()) throw new Error(i18n.t('errors.needText'));
      return { text: form.text.trim() };
    }
    case 'video': {
      if (form.videoQuery.trim()) return { video: form.videoQuery.trim() };
      if (!form.videoFile) throw new Error(i18n.t('errors.needVideo'));
      return { video: await readAsDataURI(form.videoFile) };
    }
    case 'embedding': {
      if (!form.embeddingFile) throw new Error(i18n.t('errors.needEmbedding'));
      return { embedding: await readEmbedding(form.embeddingFile) };
    }
  }
}

/**
 * Grounding query for search refinement: the current query is used as the anchor.
 * The backend requires at least one, so an empty list means training must be blocked.
 */
export async function buildGroundingQuery(
  form: SearchForm,
): Promise<Array<Record<string, unknown>>> {
  if (form.mode === 'weighted') {
    const queries = buildWeightedQueries(form);
    const text = queries.map((query) => query.text).join(' ');
    return text ? [{ text }] : [];
  }

  if (form.mode === 'text') {
    return form.text.trim() ? [{ text: form.text.trim() }] : [];
  }

  if (form.mode === 'video') {
    if (form.videoQuery.trim()) return [{ video: form.videoQuery.trim() }];
    if (form.videoFile) return [{ video: await readAsDataURI(form.videoFile) }];
    return [];
  }

  if (form.embeddingFile) return [{ embedding: await readEmbedding(form.embeddingFile) }];

  return [];
}
