import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Video } from '@/components/ui/Video';
import { MetadataDialog } from './MetadataDialog';
import { CardMenuPopover } from './CardMenuPopover';
import { useSearchActions } from '../hooks/useSearchActions';
import { cn } from '@/utils/cn';
import { useSession } from '@/context/session';
import type { RetrievedDocument } from '@/types';

const feedbackActions = [
  {
    value: true,
    labelKey: 'results.goodResult',
    Icon: ThumbsUp,
    activeClass: 'bg-positive text-on-accent hover:bg-positive hover:text-on-accent',
  },
  {
    value: false,
    labelKey: 'results.badResult',
    Icon: ThumbsDown,
    activeClass: 'bg-negative text-on-accent hover:bg-negative hover:text-on-accent',
  },
] as const;

function isVideoAsset(url: string, mimeType: string): boolean {
  return /\.(mp4|webm|mov)(\?|$)/i.test(url) || mimeType.includes('video');
}

export function ResultCard({ doc, index }: { doc: RetrievedDocument; index: number }) {
  const { t } = useTranslation();
  const { feedback, patchFeedback } = useSession();
  const [metadataOpen, setMetadataOpen] = useState(false);

  const { useWithSearch } = useSearchActions();

  const mediaUrl = doc.asset_url ?? '';
  const isVideo = isVideoAsset(mediaUrl, doc.mime_type);
  const currentFeedback = feedback[doc.id];

  const giveFeedback = (value: boolean) => {
    patchFeedback(doc.id, currentFeedback === value ? undefined : value);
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
          {feedbackActions.map(({ value, labelKey, Icon, activeClass }) => (
            <Button
              key={labelKey}
              type="button"
              size="xs"
              variant="ghost"
              title={t(labelKey)}
              aria-label={t(labelKey)}
              aria-pressed={currentFeedback === value}
              onClick={() => giveFeedback(value)}
              className={cn(
                'w-11 rounded-none font-normal',
                currentFeedback === value
                  ? activeClass
                  : 'bg-transparent text-ink-soft/75 hover:bg-ink/5 hover:text-ink',
              )}
            >
              <Icon className="size-4" fill={currentFeedback === value ? 'currentColor' : 'none'} />
            </Button>
          ))}
        </div>
        <div className="flex h-full items-center">
          <span className="mr-3 flex items-center justify-center text-xs font-semibold text-ink-soft">
            {t('results.score')}: {doc.score?.toFixed(4) ?? '—'}
          </span>

          <CardMenuPopover
            doc={doc}
            onOpenMetadata={() => setMetadataOpen(true)}
            onUseWithSearch={useWithSearch}
          />
        </div>
      </div>
      {metadataOpen && (
        <MetadataDialog metadata={doc.metadata} onClose={() => setMetadataOpen(false)} />
      )}
    </div>
  );
}
