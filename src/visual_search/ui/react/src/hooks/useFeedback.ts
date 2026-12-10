import { useCallback, useState } from 'react';
import type { Feedback, FeedbackMap } from '@/types';

export function useFeedback() {
  const [feedback, setFeedback] = useState<FeedbackMap>({});

  const setFeedbackFor = useCallback(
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

  const clear = useCallback(() => setFeedback({}), []);

  const labelled = Object.fromEntries(
    Object.entries(feedback).filter(
      (entry): entry is [string, boolean] => typeof entry[1] === 'boolean',
    ),
  );

  return { feedback, setFeedbackFor, labelled, clear };
}
