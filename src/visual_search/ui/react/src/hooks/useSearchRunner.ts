import { useCallback } from 'react';
import i18n from '@/i18n';
import { searchCollection } from '@/api/dataset';
import { useSession } from '@/context/session';
import { buildQuery, parseFilters } from '@/utils/query';
import type { SearchForm, SearchPayload } from '@/types';

export function useSearchRunner() {
  const { collectionId, form, setForm, setBusy, setResults, setError, clearFeedback } =
    useSession();

  return useCallback(
    async (overrides?: Partial<SearchForm>) => {
      if (!collectionId) {
        setError(i18n.t('errors.noCollection'));
        return;
      }

      const next: SearchForm = { ...form, ...overrides };
      setBusy(true);
      try {
        const payload: SearchPayload = {
          query: await buildQuery(next),
          top_k: next.topK,
          generate_asset_url: true,
          filters: parseFilters(next),
        };
        if (overrides) setForm(next);
        const response = await searchCollection(collectionId, payload);
        setResults(response.retrievals ?? []);
        clearFeedback();
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setBusy(false);
      }
    },
    [collectionId, form, setForm, setBusy, setResults, setError, clearFeedback],
  );
}
