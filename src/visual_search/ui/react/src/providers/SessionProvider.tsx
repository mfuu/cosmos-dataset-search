import { useCallback, useState, type ReactNode } from 'react';
import { SessionContext, type SessionState } from '@/context/session';
import { useCatalog } from '@/hooks/useCatalog';
import { useFeedback } from '@/hooks/useFeedback';
import { weightedQueryEnabled } from '@/config';
import type { RetrievedDocument, SearchForm, PatchSearchForm } from '@/types';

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

export function SessionProvider({ children }: { children: ReactNode }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const [form, setFormState] = useState<SearchForm>(initialForm);
  const [results, setResults] = useState<RetrievedDocument[]>([]);

  const setForm = useCallback((next: SearchForm) => setFormState(next), []);
  const resetForm = useCallback(() => setFormState(initialForm), []);
  const patchForm = useCallback<PatchSearchForm>(
    (key, value) => setFormState((prev) => ({ ...prev, [key]: value })),
    [],
  );

  const catalog = useCatalog(setError);
  const feedback = useFeedback();

  const value: SessionState = {
    pipelines: catalog.pipelines,
    pipeline: catalog.pipeline,
    setPipeline: catalog.setPipeline,

    collections: catalog.collections,
    collectionId: catalog.collectionId,
    setCollectionId: catalog.setCollectionId,

    form: form,
    setForm: setForm,
    patchForm: patchForm,
    resetForm: resetForm,
    results: results,
    setResults: setResults,

    feedback: feedback.feedback,
    patchFeedback: feedback.patchFeedback,
    clearFeedback: feedback.clearFeedback,

    busy,
    setBusy,
    error,
    setError,
  };

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
