import { useTranslation } from 'react-i18next';
import { LoaderCircle, Search } from 'lucide-react';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';

interface Props {
  pending?: boolean;
  onTrain: () => void;
  onClose: () => void;
}

export function ProbeDialog({ pending = false, onTrain, onClose }: Props) {
  const { t } = useTranslation();
  return (
    <Dialog open onOpenChange={(open) => !open && !pending && onClose()}>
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
            disabled={pending}
            className="font-bold text-ink"
          >
            {t('dialogs.cancel')}
          </Button>
          <Button onClick={onTrain} disabled={pending} autoFocus className="gap-2 font-bold">
            {pending ? (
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
