import { useCallback, useState } from 'react';
import type { Feedback, FeedbackMap } from '@/types';

export function useFeedback() {
  const [feedback, setFeedback] = useState<FeedbackMap>({});

  const labelled = Object.fromEntries(
    Object.entries(feedback).filter(
      (entry): entry is [string, boolean] => typeof entry[1] === 'boolean',
    ),
  );

  const patchFeedback = useCallback(
    (id: string, value: Feedback) =>
      setFeedback((prev) => {
        if (value === undefined) {
          const next = { ...prev };
          delete next[id];
          return next;
        }
        return { ...prev, [id]: value };
      }),
    [],
  );

  const clearFeedback = useCallback(() => setFeedback({}), []);

  return { feedback, labelled, patchFeedback, clearFeedback };
}
