import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useSession } from '@/context/session';
import { useToast } from '@/hooks/useToast';
import { getCollection } from '@/api/dataset';
import { summarizePipeline } from '@/utils/pipeline';

export function useCatalogDetails() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { pipelines, pipeline, collectionId } = useSession();

  const loadCollectionDetails = useCallback(async (): Promise<Array<[string, string]>> => {
    if (!collectionId) return [];
    try {
      const info = await getCollection(collectionId);
      if (!info) return [];

      return [
        [t('dialogs.id'), info.collection.id],
        [t('dialogs.totalDocuments'), String(info.total_documents_count)],
        [t('dialogs.name'), info.collection.name],
        [t('dialogs.createdAt'), info.collection.created_at],
        [t('dialogs.createdPipeline'), info.collection.pipeline],
      ];
    } catch (err) {
      toast({
        description: (err as Error).message,
        variant: 'error',
      });
      return [];
    }
  }, [collectionId, t, toast]);

  const loadPipelineDetails = useCallback(async (): Promise<Array<[string, string]>> => {
    const current = pipelines.find((p) => p.id === pipeline);
    if (!current) return [];

    const summary = summarizePipeline(current);
    const emptyText = t('dialogs.none');
    return [
      [t('dialogs.id'), current.id],
      [t('dialogs.description'), summary.description ?? emptyText],
      [t('dialogs.indexType'), summary.indexType ?? emptyText],
      [t('dialogs.modelName'), summary.modelName ?? emptyText],
      [t('dialogs.embeddingDimension'), summary.embeddingDimension ?? emptyText],
      [t('dialogs.similarity'), summary.similarity ?? emptyText],
    ];
  }, [pipelines, pipeline, t]);

  return { loadCollectionDetails, loadPipelineDetails };
}
