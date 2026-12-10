import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Download,
  Settings2,
  X,
  LoaderCircle,
  AlertTriangle,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { MetadataDialog } from './modals/MetadataDialog';
import { CardMenuPopover } from './popovers/CardMenuPopover';
import { Button } from './ui/button';
import { Video } from './ui/video';
import { useToast } from '@/hooks/useToast';
import { downloadQueryEmbedding } from '@/utils/export';
import type { Feedback, FeedbackMap, RetrievedDocument } from '@/types';

function isVideoAsset(url: string, mimeType: string): boolean {
  return /\.(mp4|webm|mov)(\?|$)/i.test(url) || mimeType.includes('video');
}

interface Props {
  results: RetrievedDocument[];
  embeddingFile: File | null;
  busy: boolean;
  error: string;
  feedback: FeedbackMap;
  onFeedback: (id: string, value: Feedback) => void;
  onClear: () => void;
  onOpenProbe: () => void;
  onUseWithSearch: (doc: RetrievedDocument) => void;
}

function ResultCard({
  doc,
  index,
  feedback,
  onFeedback,
  onUseWithSearch,
}: {
  doc: RetrievedDocument;
  index: number;
  feedback: Feedback;
  onFeedback: (id: string, value: Feedback) => void;
  onUseWithSearch: (doc: RetrievedDocument) => void;
}) {
  const { t } = useTranslation();
  const [metadataOpen, setMetadataOpen] = useState(false);

  const mediaUrl = doc.asset_url ?? '';
  const isVideo = isVideoAsset(mediaUrl, doc.mime_type);

  const giveFeedback = (value: boolean) => {
    onFeedback(doc.id, feedback === value ? undefined : value);
  };

  return (
    <div
      data-index={index}
      className={cn(
        'group flex flex-col overflow-hidden rounded-card border border-line bg-card transition-colors',
        'hover:border-line-strong',
      )}
    >
      <div className="flex-1 relative flex aspect-frame items-center justify-center overflow-hidden bg-surface-media">
        {isVideo ? (
          <Video src={mediaUrl} />
        ) : (
          <img
            src={mediaUrl}
            alt={doc.content || t('results.resultAlt')}
            className="h-full w-full object-cover"
          />
        )}
      </div>
      <div className="p-1 flex justify-between items-center border-t border-line-faint">
        <div className="flex rounded-xl overflow-hidden">
          <Button
            type="button"
            size="xs"
            variant="ghost"
            title={t('results.goodResult')}
            aria-label={t('results.goodResult')}
            aria-pressed={feedback === true}
            onClick={() => giveFeedback(true)}
            className={cn(
              'w-11 rounded-none font-normal',
              feedback === true
                ? 'bg-positive text-on-accent hover:bg-positive hover:text-on-accent'
                : 'bg-transparent text-ink-soft/75 hover:bg-ink/5 hover:text-ink',
            )}
          >
            <ThumbsUp className="size-4" fill={feedback === true ? 'currentColor' : 'none'} />
          </Button>
          <Button
            type="button"
            size="xs"
            variant="ghost"
            title={t('results.badResult')}
            aria-label={t('results.badResult')}
            aria-pressed={feedback === false}
            onClick={() => giveFeedback(false)}
            className={cn(
              'w-11 rounded-none font-normal',
              feedback === false
                ? 'bg-negative text-on-accent hover:bg-negative hover:text-on-accent'
                : 'bg-transparent text-ink-soft/75 hover:bg-ink/5 hover:text-ink',
            )}
          >
            <ThumbsDown className="size-4" fill={feedback === false ? 'currentColor' : 'none'} />
          </Button>
        </div>

        <div className="flex h-full items-center">
          <span className="mr-3 flex items-center justify-center text-xs font-semibold text-ink-soft">
            {t('results.score')}: {doc.score?.toFixed(4) ?? '—'}
          </span>

          <CardMenuPopover
            doc={doc}
            onOpenMetadata={() => setMetadataOpen(true)}
            onUseWithSearch={onUseWithSearch}
          />
        </div>
      </div>
      {metadataOpen && (
        <MetadataDialog metadata={doc.metadata} onClose={() => setMetadataOpen(false)} />
      )}
    </div>
  );
}

export function ResultsPanel({
  results,
  embeddingFile,
  busy,
  error,
  feedback,
  onFeedback,
  onClear,
  onOpenProbe,
  onUseWithSearch,
}: Props) {
  const { t } = useTranslation();
  const { toast } = useToast();

  const downloadEmbedding = () => {
    downloadQueryEmbedding(embeddingFile).catch((err) =>
      toast({
        title: t('results.downloadQueryEmbedding'),
        description: (err as Error).message,
        variant: 'error',
      }),
    );
  };

  const hasFeedback = Object.keys(feedback).length > 0;

  return (
    <main className="results-scroll flex flex-col px-6 py-5 sm:px-8 overflow-y-auto">
      <div className="mb-3 shrink-0 border-b border-line-subtle pb-3">
        <h2 className="text-xl font-bold leading-none tracking-tight">{t('catalog.output')}</h2>
      </div>

      <div className="mb-4 flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-4">
          <span className="text-sm font-semibold text-ink">{t('results.title')}</span>
          <Button
            type="button"
            size="xs"
            variant="outline"
            onClick={downloadEmbedding}
            disabled={!embeddingFile}
            className="gap-1.5 border-line-strong bg-transparent font-medium text-ink-dim hover:text-ink"
          >
            <Download className="h-3.5 w-3.5" /> {t('results.downloadQueryEmbedding')}
          </Button>
        </div>
        <div className="flex shrink-0 items-center gap-4">
          <span aria-hidden className="hidden h-5 w-px bg-line sm:block" />
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={onClear}
            disabled={!hasFeedback}
            className="gap-2 text-xs font-semibold text-ink hover:bg-transparent hover:text-brand"
          >
            <X className="h-4 w-4" /> {t('results.clearRatings')}
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={onOpenProbe}
            disabled={!hasFeedback}
            className="gap-2 text-xs font-semibold text-ink hover:bg-transparent hover:text-brand"
          >
            <Settings2 className="h-4 w-4" /> {t('results.trainProbe')}
          </Button>
        </div>
      </div>

      <div className="results-grid flex-1 gap-2">
        {busy ? (
          <div className="col-span-full mt-50 flex items-center justify-center text-ink text-2xl">
            <LoaderCircle className="size-10 animate-spin" />
          </div>
        ) : error ? (
          <div className="col-span-full py-10 flex flex-col items-center justify-center gap-2">
            <AlertTriangle className="size-10 text-danger-accent" />
            <span className="text-sm text-muted">{error}</span>
          </div>
        ) : (
          <>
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
          </>
        )}
      </div>
    </main>
  );
}
