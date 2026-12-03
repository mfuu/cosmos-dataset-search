import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Copy } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';

interface Props {
  metadata: Record<string, unknown> | null;
  onClose: () => void;
}

const formatValue = (value: unknown): string => {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};

export function MetadataDialog({ metadata, onClose }: Props) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState<string | null>(null);

  const rows = Object.entries(metadata ?? {}).map(([key, value]) => ({
    key,
    label: `meta.${key}`,
    value: formatValue(value),
  }));

  const copy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopied(id);
    window.setTimeout(() => setCopied((current) => (current === id ? null : current)), 2000);
  };

  const copyAll = () => {
    const payload = Object.fromEntries(rows.map((row) => [row.label, row.value]));
    copy('__all__', JSON.stringify(payload, null, 2));
  };

  const copyIcon = (id: string) =>
    copied === id ? <Check className="h-4 w-4 text-brand" /> : <Copy className="h-4 w-4" />;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent onOpenAutoFocus={(event) => event.preventDefault()}>
        <DialogHeader className="mb-3 pr-8">
          <DialogTitle>{t('results.metadata')}</DialogTitle>
        </DialogHeader>

        <p className="text-sm leading-relaxed text-ink-dim">{t('results.metadataIntro')}</p>

        <div className="my-4 border-t border-line-subtle" />

        <button
          onClick={copyAll}
          disabled={!rows.length}
          className="mb-4 flex items-center gap-2 rounded-md text-13 font-bold text-ink transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand/60"
        >
          <span className="text-brand">{copyIcon('__all__')}</span>
          {copied === '__all__' ? t('results.copied') : t('results.copyAll')}
        </button>

        <div className="flex max-h-120 flex-col gap-4 overflow-y-auto pr-1">
          {rows.map((row) => (
            <div className="flex gap-2" key={row.key}>
              <button
                onClick={() => copy(row.key, row.value)}
                title={t('results.copyValue')}
                aria-label={`${t('results.copyValue')}: ${row.label}`}
                className="mt-0.5 shrink-0 self-start text-muted transition-colors hover:text-ink focus-visible:text-ink focus-visible:outline-none"
              >
                {copyIcon(row.key)}
              </button>
              <span className="w-40 shrink-0 break-all text-sm text-ink">{row.label}</span>
              <span className="min-w-0 flex-1 break-all text-sm leading-relaxed text-ink-dim">
                {row.value}
              </span>
            </div>
          ))}
          {!rows.length && <div className="text-sm text-muted">{t('results.noData')}</div>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
