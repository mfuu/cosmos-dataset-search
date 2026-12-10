import { useCallback, useState } from 'react';
import i18n from '@/i18n';
import { searchCollection } from '@/api/dataset';
import { readAsDataURI, readEmbedding } from '@/utils/files';
import { weightedQueryEnabled } from '@/config';
import type {
  QueryMode,
  QueryPayload,
  RetrievedDocument,
  SearchPayload,
  WeightedQuery,
} from '@/types';

export interface SearchForm {
  mode: QueryMode;
  text: string;
  scene: string;
  object: string;
  action: string;
  activity: string;
  details: string;
  videoFile: File | null;
  videoQuery: string;
  previewUrl: string;
  embeddingFile: File | null;
  topK: number;
  metadataFilter: string;
}

const initialForm: SearchForm = {
  mode: weightedQueryEnabled() ? 'weighted' : 'text',
  text: '',
  scene: '',
  object: '',
  action: '',
  activity: '',
  details: '',
  videoFile: null,
  videoQuery: '',
  previewUrl: '',
  embeddingFile: null,
  topK: 20,
  metadataFilter: '',
};

function parseJsonObject(value: string, label: string): Record<string, unknown> {
  if (!value.trim()) return {};
  const parsed: unknown = JSON.parse(value);
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error(i18n.t('errors.badJsonObject', { name: label }));
  }
  return parsed as Record<string, unknown>;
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

async function buildQuery(form: SearchForm): Promise<QueryPayload> {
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

export function useSearch(onError: (message: string) => void, onSuccess?: () => void) {
  const [form, setForm] = useState<SearchForm>(initialForm);
  const [results, setResults] = useState<RetrievedDocument[]>([]);
  const [busy, setBusy] = useState(false);

  const patch = useCallback(
    <K extends keyof SearchForm>(key: K, value: SearchForm[K]) =>
      setForm((prev) => ({ ...prev, [key]: value })),
    [],
  );

  const reset = useCallback(() => {
    setForm(initialForm);
    setResults([]);
  }, []);

  const clearResults = useCallback(() => setResults([]), []);

  const run = useCallback(
    async (collectionId: string, overrides?: Partial<SearchForm>) => {
      if (!collectionId) {
        onError(i18n.t('errors.noCollection'));
        return;
      }
      const next: SearchForm = { ...form, ...overrides };
      setBusy(true);
      try {
        const payload: SearchPayload = {
          query: await buildQuery(next),
          top_k: next.topK,
          generate_asset_url: true,
          filters: parseJsonObject(next.metadataFilter, i18n.t('query.metadataFilters')),
        };
        if (overrides) setForm(next);
        const response = await searchCollection(collectionId, payload);
        setResults(response.retrievals ?? []);
        onSuccess?.();
      } catch (err) {
        onError((err as Error).message);
      } finally {
        setBusy(false);
      }
    },
    [form, onError, onSuccess],
  );

  return { form, patch, reset, results, busy, run, clearResults, setResults };
}
