import React, { useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

interface Props {
  src: string;
  className?: string;
  onError?: () => void;
}

export const Video = React.memo<Props>(({ src, className, onError }) => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [showControls, setShowControls] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);

  return (
    <div
      className={cn('relative h-full w-full bg-surface-media', className)}
      onMouseEnter={() => setShowControls(true)}
      onMouseLeave={() => setShowControls(false)}
    >
      <video
        src={src}
        controls={showControls}
        playsInline
        preload="metadata"
        className="h-full w-full object-cover"
        onLoadedData={() => setLoading(false)}
        onCanPlay={() => setLoading(false)}
        onError={() => {
          setLoading(false);
          setPreviewFailed(true);
          onError?.();
        }}
      />

      {loading && !showControls && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-muted">
          <LoaderCircle className="size-10 animate-spin" />
        </div>
      )}

      {previewFailed && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-sm text-muted">
          {t('errors.videoPreviewFailed')}
        </div>
      )}
    </div>
  );
});
