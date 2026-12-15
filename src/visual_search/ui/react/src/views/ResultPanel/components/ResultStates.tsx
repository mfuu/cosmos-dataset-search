import { useTranslation } from 'react-i18next';
import { AlertTriangle, LoaderCircle } from 'lucide-react';

export function BusyState() {
  return (
    <div className="col-span-full mt-50 flex items-center justify-center text-ink text-2xl">
      <LoaderCircle className="size-10 animate-spin" />
    </div>
  );
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div className="col-span-full py-10 flex flex-col items-center justify-center gap-2">
      <AlertTriangle className="size-10 text-danger-accent" />
      <span className="text-sm text-muted">{message}</span>
    </div>
  );
}

export function EmptyState() {
  const { t } = useTranslation();
  return <div className="col-span-full py-10 text-center text-muted">{t('results.empty')}</div>;
}
