import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/context/toast';
import { useSession } from '@/context/session';
import { useSearchRunner } from '@/hooks/useSearchRunner';
import { embeddingCsv, probeEmbeddingFilename } from '@/utils/export';
import { trainSearchRefinement } from '@/api/dataset';
import { buildGroundingQuery } from '@/utils/query';

export function useProbeActions() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { form, collectionId, feedback } = useSession();

  const [probing, setProbing] = useState(false);

  const doSearch = useSearchRunner();

  const runProbe = useCallback(
    async (onSuccess?: () => void) => {
      setProbing(true);
      try {
        const grounding = await buildGroundingQuery(form);
        if (!grounding.length) throw new Error(t('errors.groundingRequired'));

        const labelled = Object.fromEntries(
          Object.entries(feedback).filter(
            (entry): entry is [string, boolean] => typeof entry[1] === 'boolean',
          ),
        );
        const response = await trainSearchRefinement({
          grounding_queries: grounding,
          labels: [{ collection_name: collectionId, labelled_documents: labelled }],
        });
        const embedding = response.queries?.[0]?.embedding;
        if (!embedding) throw new Error(t('errors.probeFailed'));

        const embeddingFile = new File([embeddingCsv(embedding)], probeEmbeddingFilename(), {
          type: 'text/csv;charset=utf-8',
        });
        onSuccess?.();
        await doSearch({ mode: 'embedding', embeddingFile });
      } catch (err) {
        toast({
          description: (err as Error).message,
          variant: 'error',
        });
      } finally {
        setProbing(false);
      }
    },
    [form, collectionId, feedback, setProbing, toast, doSearch, t],
  );

  return { runProbe, probing };
}
