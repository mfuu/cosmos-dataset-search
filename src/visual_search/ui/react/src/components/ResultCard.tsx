import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { MetadataDialog } from './modals/MetadataDialog';
import { CardMenuPopover } from './popovers/CardMenuPopover';
import { Video } from './ui/video';
import type { Feedback, RetrievedDocument } from '@/types';

interface Props {
  doc: RetrievedDocument;
  index: number;
  feedback: Feedback;
  onFeedback: (id: string, value: Feedback) => void;
  onUseWithSearch: (doc: RetrievedDocument) => void;
}

function isVideoAsset(url: string, mimeType: string): boolean {
  return /\.(mp4|webm|mov)(\?|$)/i.test(url) || mimeType.includes('video');
}

export function ResultCard({ doc, index, feedback, onFeedback, onUseWithSearch }: Props) {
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
      <div className="relative flex aspect-frame items-center justify-center overflow-hidden bg-surface-media">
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
      <div className="p-1 h-10 flex justify-between items-center border-t border-line-faint">
        <div className="flex h-full rounded-xl overflow-hidden">
          <button
            title={t('results.goodResult')}
            aria-label={t('results.goodResult')}
            aria-pressed={feedback === true}
            onClick={() => giveFeedback(true)}
            className={cn(
              'flex w-11 items-center justify-center border-0 transition-colors',
              feedback === true
                ? 'bg-positive text-on-accent'
                : 'bg-transparent text-ink-soft/75 hover:bg-ink/5 hover:text-ink',
            )}
          >
            <ThumbsUp className="h-4 w-4" fill={feedback === true ? 'currentColor' : 'none'} />
          </button>
          <button
            title={t('results.badResult')}
            aria-label={t('results.badResult')}
            aria-pressed={feedback === false}
            onClick={() => giveFeedback(false)}
            className={cn(
              'flex w-11 items-center justify-center border-0 transition-colors',
              feedback === false
                ? 'bg-negative text-on-accent'
                : 'bg-transparent text-ink-soft/75 hover:bg-ink/5 hover:text-ink',
            )}
          >
            <ThumbsDown className="h-4 w-4" fill={feedback === false ? 'currentColor' : 'none'} />
          </button>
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
