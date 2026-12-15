import { createContext, useContext } from 'react';
import type {
  Collection,
  Feedback,
  FeedbackMap,
  Pipeline,
  RetrievedDocument,
  SearchForm,
  PatchSearchForm,
} from '@/types';

export interface SessionState {
  pipelines: Pipeline[];
  pipeline: string;
  setPipeline: (name: string) => void;

  collections: Collection[];
  collectionId: string;
  setCollectionId: (id: string) => void;

  form: SearchForm;
  setForm: (form: SearchForm) => void;
  patchForm: PatchSearchForm;
  resetForm: () => void;

  results: RetrievedDocument[];
  setResults: (results: RetrievedDocument[]) => void;

  feedback: FeedbackMap;
  patchFeedback: (id: string, value: Feedback) => void;
  clearFeedback: () => void;

  busy: boolean;
  setBusy: (busy: boolean) => void;
  error: string;
  setError: (message: string) => void;
}

export const SessionContext = createContext<SessionState | undefined>(undefined);

export function useSession(): SessionState {
  const context = useContext(SessionContext);
  if (!context) throw new Error('useSession must be used within SessionProvider');
  return context;
}
