import { useTranslation } from 'react-i18next';
import { Download, Settings2, X, LoaderCircle } from 'lucide-react';
import { ResultCard } from './ResultCard';
import type { Feedback, FeedbackMap, RetrievedDocument } from '@/types';

interface Props {
  results: RetrievedDocument[];
  busy: boolean;
  feedback: FeedbackMap;
  onFeedback: (id: string, value: Feedback) => void;
  onClear: () => void;
  canDownloadEmbedding: boolean;
  onDownloadEmbedding: () => void;
  onOpenProbe: () => void;
  onUseWithSearch: (doc: RetrievedDocument) => void;
}

export function ResultsPanel({
  results,
  busy,
  feedback,
  onFeedback,
  onClear,
  canDownloadEmbedding,
  onDownloadEmbedding,
  onOpenProbe,
  onUseWithSearch,
}: Props) {
  const { t } = useTranslation();

  const hasFeedback = Object.keys(feedback).length > 0;

  return (
    <main className="results-scroll flex flex-col px-6 py-5 sm:px-8 overflow-y-auto">
      <div className="mb-3 shrink-0 border-b border-line-subtle pb-3">
        <h2 className="text-xl font-bold leading-none tracking-tight">{t('catalog.output')}</h2>
      </div>

      <div className="mb-4 flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-4">
          <span className="text-sm font-semibold text-ink">{t('results.title')}</span>
          <button
            onClick={onDownloadEmbedding}
            disabled={!canDownloadEmbedding}
            className="flex h-7 items-center gap-1.5 rounded-md border border-line-strong bg-transparent px-2.5 text-xs font-medium text-ink-dim transition-colors hover:border-line-strong hover:text-ink"
          >
            <Download className="h-3.5 w-3.5" /> {t('results.downloadQueryEmbedding')}
          </button>
        </div>
        <div className="flex shrink-0 items-center gap-4">
          <span aria-hidden className="hidden h-5 w-px bg-line sm:block" />
          <button
            onClick={onClear}
            disabled={!hasFeedback}
            className="flex items-center gap-2 text-13 font-semibold text-ink transition-colors hover:text-brand"
          >
            <X className="h-4 w-4" /> {t('results.clearRatings')}
          </button>
          <button
            onClick={onOpenProbe}
            disabled={!hasFeedback}
            className="flex items-center gap-2 text-13 font-semibold text-ink transition-colors hover:text-brand"
          >
            <Settings2 className="h-4 w-4" /> {t('results.trainProbe')}
          </button>
        </div>
      </div>

      <div className="results-grid flex-1 gap-2 relative">
        {results.map((doc, i) => (
          <ResultCard
            key={`${doc.id}-${i}`}
            doc={doc}
            index={i}
            feedback={feedback[doc.id]}
            onFeedback={onFeedback}
            onUseWithSearch={onUseWithSearch}
          />
        ))}
        {!results.length && (
          <div className="col-span-full py-10 text-center text-muted">{t('results.empty')}</div>
        )}
        {busy && (
          <div className="absolute w-full h-full flex items-center justify-center bg-panel/50 text-ink text-2xl">
            <LoaderCircle className="size-10 animate-spin" />
          </div>
        )}
      </div>
    </main>
  );
}
