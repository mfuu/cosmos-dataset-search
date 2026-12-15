import { useCallback, useEffect, useState } from 'react';
import { listCollections, listPipelines } from '@/api/dataset';
import type { Collection, Pipeline } from '@/types';

export function useCatalog(onError?: (message: string) => void) {
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [pipeline, setPipelineState] = useState('');

  const [allCollections, setAllCollections] = useState<Collection[]>([]);
  const [collectionId, setCollectionId] = useState('');

  useEffect(() => {
    let cancelled = false;
    Promise.all([listPipelines(), listCollections()])
      .then(([p, c]) => {
        if (cancelled) return;

        const availablePipelines = p.pipelines.filter((x) => x.enabled);
        const firstPipeline = availablePipelines[0]?.id ?? '';
        setPipelines(availablePipelines);
        setPipelineState(firstPipeline);

        setAllCollections(c.collections);
        setCollectionId(c.collections.find((x) => x.pipeline === firstPipeline)?.id ?? '');
      })
      .catch((err) => onError?.((err as Error).message));

    return () => {
      cancelled = true;
    };
  }, [onError]);

  const collections = allCollections.filter((x) => x.pipeline === pipeline);

  const setPipeline = useCallback(
    (name: string) => {
      setPipelineState(name);
      setCollectionId(allCollections.find((x) => x.pipeline === name)?.id ?? '');
    },
    [allCollections],
  );

  return { pipelines, collections, pipeline, setPipeline, collectionId, setCollectionId };
}
