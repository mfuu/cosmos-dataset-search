import { useCallback } from 'react';
import { useSession } from '@/context/session';
import { useSearchRunner } from '@/hooks/useSearchRunner';

export function useQueryActions() {
  const { resetForm, setResults, clearFeedback, setError } = useSession();
  const run = useSearchRunner();

  const runSearch = useCallback(() => {
    setError('');
    void run();
  }, [run, setError]);

  const resetSearch = useCallback(() => {
    resetForm();
    setResults([]);
    clearFeedback();
    setError('');
  }, [resetForm, setResults, clearFeedback, setError]);

  return { runSearch, resetSearch };
}
