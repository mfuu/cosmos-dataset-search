import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/context/toast';
import { useSearchRunner } from '@/hooks/useSearchRunner';
import type { RetrievedDocument } from '@/types';

export function useSearchActions() {
  const { t } = useTranslation();
  const { toast } = useToast();

  const doSearch = useSearchRunner();

  const useWithSearch = useCallback(
    async (doc: RetrievedDocument) => {
      const metadata = doc.metadata;
      const videoReference = metadata?.source_id ?? metadata?.filename;
      if (typeof videoReference !== 'string' || !videoReference.trim()) {
        toast({
          description: t('errors.noAsset'),
          variant: 'error',
        });
        return;
      }

      await doSearch({
        mode: 'video',
        videoFile: null,
        videoQuery: `cdsdoc://${videoReference.trim()}`,
        previewUrl: doc.asset_url ?? '',
      });
    },
    [doSearch, toast, t],
  );

  return { useWithSearch };
}
