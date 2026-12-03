import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import { trainSearchRefinement } from './api/dataset';
import { siteTitle } from './config';
import { BrandBar } from './components/BrandBar';
import { QueryPanel } from './components/QueryPanel';
import { ResultsPanel } from './components/ResultsPanel';
import { ProbeDialog } from './components/modals/ProbeDialog';
import { useCatalog } from './hooks/useCatalog';
import { useFeedback } from './hooks/useFeedback';
import { buildGroundingQuery, useSearch } from './hooks/useSearch';
import { downloadQueryEmbedding, embeddingCsv, probeEmbeddingFilename } from './utils/export';
import type { RetrievedDocument } from './types';
import { summarizePipeline } from './utils/pipeline';

export default function App() {
  const { t, i18n } = useTranslation();
  const [error, setError] = useState('');
  const showError = useCallback((message: string) => setError(message), []);
  const clearError = useCallback(() => setError(''), []);

  const [probeOpen, setProbeOpen] = useState(false);
  const [probing, setProbing] = useState(false);

  useEffect(() => {
    document.title = siteTitle();
    document.documentElement.lang = i18n.language;
  }, [i18n.language]);

  const catalog = useCatalog(showError);
  const feedback = useFeedback();
  const search = useSearch(showError, feedback.clear);

  const loadCollectionDetails = async (): Promise<Array<[string, string]>> => {
    try {
      const info = await catalog.loadCollectionDetails();
      if (!info) return [];

      return [
        [t('dialogs.id'), info.collection.id],
        [t('dialogs.totalDocuments'), String(info.total_documents_count)],
        [t('dialogs.name'), info.collection.name],
        [t('dialogs.createdAt'), info.collection.created_at],
        [t('dialogs.createdPipeline'), info.collection.pipeline],
      ];
    } catch (err) {
      showError((err as Error).message);
      return [];
    }
  };

  const loadPipelineDetails = async (): Promise<Array<[string, string]>> => {
    const pipeline = catalog.pipelines.find((p) => p.id === catalog.pipeline);
    if (!pipeline) return [];

    const summary = summarizePipeline(pipeline);
    const emptyText = t('dialogs.none');
    return [
      [t('dialogs.id'), pipeline.id],
      [t('dialogs.description'), summary.description ?? emptyText],
      [t('dialogs.indexType'), summary.indexType ?? emptyText],
      [t('dialogs.modelName'), summary.modelName ?? emptyText],
      [t('dialogs.embeddingDimension'), summary.embeddingDimension ?? emptyText],
      [t('dialogs.similarity'), summary.similarity ?? emptyText],
    ];
  };

  const runProbe = async () => {
    const { labelled } = feedback;

    setProbing(true);
    try {
      const grounding = await buildGroundingQuery(search.form);
      if (!grounding.length) throw new Error(t('errors.groundingRequired'));

      const response = await trainSearchRefinement({
        grounding_queries: grounding,
        labels: [{ collection_name: catalog.collectionId, labelled_documents: labelled }],
      });
      const embedding = response.queries?.[0]?.embedding;
      if (!embedding) throw new Error(t('errors.probeFailed'));

      const embeddingFile = new File([embeddingCsv(embedding)], probeEmbeddingFilename(), {
        type: 'text/csv;charset=utf-8',
      });
      setProbeOpen(false);
      await search.run(catalog.collectionId, { mode: 'embedding', embeddingFile });
    } catch (err) {
      setProbeOpen(false);
      showError((err as Error).message);
    } finally {
      setProbing(false);
    }
  };

  const searchWithResult = async (doc: RetrievedDocument) => {
    if (!doc.asset_url) {
      showError(t('errors.noAsset'));
      return;
    }

    await search.run(catalog.collectionId, {
      mode: 'video',
      videoUrl: doc.asset_url,
      videoFile: null,
    });
  };

  const { embeddingFile } = search.form;
  const canDownloadEmbedding = search.form.mode === 'embedding' && Boolean(embeddingFile);

  return (
    <div className="app-shell flex flex-col bg-canvas">
      <BrandBar />

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 mx-6 mt-3 shrink-0 rounded-md border border-danger-line bg-danger p-3"
        >
          <span className="text-sm text-danger-ink">{error}</span>
          <button onClick={clearError} className="ml-auto">
            <X className="w-4 h-4 text-danger-ink"></X>
          </button>
        </div>
      )}

      <div className="layout-main min-h-0 flex-1 overflow-hidden">
        <QueryPanel
          pipelines={catalog.pipelines}
          pipeline={catalog.pipeline}
          onPipelineChange={catalog.changePipeline}
          loadPipelineDetails={loadPipelineDetails}
          collections={catalog.collections}
          collectionId={catalog.collectionId}
          onCollectionChange={catalog.setCollectionId}
          loadCollectionDetails={loadCollectionDetails}
          form={search.form}
          onFormChange={search.patch}
          busy={search.busy}
          onRun={() => search.run(catalog.collectionId)}
          onReset={() => {
            search.reset();
            feedback.clear();
            clearError();
          }}
        />

        <ResultsPanel
          results={search.results}
          busy={search.busy}
          feedback={feedback.feedback}
          onFeedback={feedback.setFeedbackFor}
          onClear={feedback.clear}
          canDownloadEmbedding={canDownloadEmbedding}
          onDownloadEmbedding={() => {
            downloadQueryEmbedding(embeddingFile).catch((err) => showError((err as Error).message));
          }}
          onOpenProbe={() => setProbeOpen(true)}
          onUseWithSearch={(doc) => searchWithResult(doc)}
        />
      </div>

      {probeOpen && (
        <ProbeDialog
          pending={probing}
          onTrain={() => runProbe()}
          onClose={() => setProbeOpen(false)}
        />
      )}
    </div>
  );
}
