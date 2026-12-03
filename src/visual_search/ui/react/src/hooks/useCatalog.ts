import { useCallback, useEffect, useState } from 'react';
import { getCollection, listCollections, listPipelines } from '@/api/dataset';
import type { Collection, CollectionInfo, Pipeline } from '@/types';

export function useCatalog(onError: (message: string) => void) {
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [allCollections, setAllCollections] = useState<Collection[]>([]);
  const [pipeline, setPipeline] = useState('');
  const [collectionId, setCollectionId] = useState('');

  useEffect(() => {
    let cancelled = false;
    Promise.all([listPipelines(), listCollections()])
      .then(([p, c]) => {
        if (cancelled) return;
        const enabled = p.pipelines.filter((x) => x.enabled);
        const shown = enabled.length ? enabled : p.pipelines;
        setPipelines(shown);
        const first = shown[0]?.id ?? '';
        setPipeline(first);
        setAllCollections(c.collections);
        setCollectionId(c.collections.find((x) => x.pipeline === first)?.id ?? '');
      })
      .catch((err) => onError((err as Error).message));
    return () => {
      cancelled = true;
    };
  }, [onError]);

  const collections = allCollections.filter((x) => x.pipeline === pipeline);

  const changePipeline = useCallback(
    (name: string) => {
      setPipeline(name);
      setCollectionId(allCollections.find((x) => x.pipeline === name)?.id ?? '');
    },
    [allCollections],
  );

  const loadCollectionDetails = useCallback(async (): Promise<CollectionInfo | null> => {
    if (!collectionId) return null;
    return getCollection(collectionId);
  }, [collectionId]);

  return {
    pipelines,
    collections,
    pipeline,
    changePipeline,
    collectionId,
    setCollectionId,
    loadCollectionDetails,
  };
}
