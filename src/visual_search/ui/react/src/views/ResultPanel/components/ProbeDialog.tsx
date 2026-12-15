import { useTranslation } from 'react-i18next';
import { LoaderCircle, Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { useProbeActions } from '../hooks/useProbeActions';

interface Props {
  onClose: () => void;
}

export function ProbeDialog({ onClose }: Props) {
  const { t } = useTranslation();
  const { runProbe, probing } = useProbeActions();

  return (
    <Dialog open onOpenChange={(open) => !open && !probing && onClose()}>
      <DialogContent>
        <DialogHeader className="mb-5 pr-8">
          <DialogTitle>{t('dialogs.probeTitle')}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4 text-sm leading-relaxed text-ink-soft">
          <p>{t('dialogs.probeIntro')}</p>
          <p>{t('dialogs.probeApply')}</p>
          <p>{t('dialogs.probeEffect')}</p>
        </div>
        <div className="mt-7 flex items-center justify-end gap-3">
          <Button
            variant="ghost"
            onClick={onClose}
            disabled={probing}
            className="font-bold text-ink"
          >
            {t('dialogs.cancel')}
          </Button>
          <Button
            onClick={() => runProbe(onClose)}
            disabled={probing}
            autoFocus
            className="gap-2 font-bold"
          >
            {probing ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            {t('dialogs.trainApply')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
