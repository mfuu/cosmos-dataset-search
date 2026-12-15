import { useTranslation } from 'react-i18next';
import { Download, Settings2, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ResultCard } from './components/ResultCard';
import { BusyState, EmptyState, ErrorState } from './components/ResultStates';
import { ProbeDialog } from './components/ProbeDialog';
import { useSession } from '@/context/session';
import { useToast } from '@/hooks/useToast';
import { downloadQueryEmbedding } from '@/utils/export';
import { useState } from 'react';

export function ResultPanel() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { form, results, busy, error, feedback, clearFeedback } = useSession();

  const [probeOpen, setProbeOpen] = useState(false);

  const embeddingFile = form.embeddingFile;

  const downloadEmbedding = () => {
    downloadQueryEmbedding(embeddingFile).catch((err) =>
      toast({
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
            onClick={clearFeedback}
            disabled={!hasFeedback}
            className="gap-2 text-xs font-semibold text-ink hover:bg-transparent hover:text-brand"
          >
            <X className="h-4 w-4" /> {t('results.clearRatings')}
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={() => setProbeOpen(true)}
            disabled={!hasFeedback}
            className="gap-2 text-xs font-semibold text-ink hover:bg-transparent hover:text-brand"
          >
            <Settings2 className="h-4 w-4" /> {t('results.trainProbe')}
          </Button>
        </div>
      </div>

      <div className="results-grid flex-1 gap-2">
        {busy ? (
          <BusyState />
        ) : error ? (
          <ErrorState message={error} />
        ) : (
          <>
            {results.map((doc, i) => (
              <ResultCard key={`${doc.id}-${i}`} doc={doc} index={i} />
            ))}

            {!results.length && <EmptyState />}
          </>
        )}
      </div>

      {probeOpen && <ProbeDialog onClose={() => setProbeOpen(false)} />}
    </main>
  );
}
