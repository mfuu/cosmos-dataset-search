import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Copy } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { copyText } from '@/utils/clipboard';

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

  const visibleKeys = new Set(['filename', 'indexed_at', 'source_id', 'source_url']);
  const rows = Object.entries(metadata ?? {})
    .filter(([key]) => visibleKeys.has(key))
    .map(([key, value]) => ({
      key,
      label: `meta.${key}`,
      value: formatValue(value),
      rawValue: value,
    }));

  const copy = async (id: string, text: string) => {
    const ok = await copyText(text);
    if (!ok) return;
    setCopied(id);
    window.setTimeout(() => setCopied((current) => (current === id ? null : current)), 2000);
  };

  // Copied payloads are Milvus filter conditions, matching the format the
  // metadata-filter input expects.
  const condition = (row: (typeof rows)[number]) => ({
    field: row.label,
    operator: '==',
    value: row.rawValue,
  });

  const copyOne = (row: (typeof rows)[number]) => {
    copy(row.key, JSON.stringify(condition(row), null, 2));
  };

  const copyAll = () => {
    const payload = {
      operator: 'AND',
      conditions: rows.map(condition),
    };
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

        <Button
          type="button"
          size="icon"
          variant="ghost"
          onClick={copyAll}
          disabled={!rows.length}
          className="mb-4 justify-start gap-2 rounded-md font-bold text-ink hover:bg-transparent hover:text-brand focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand/60"
        >
          <span className="text-brand">{copyIcon('__all__')}</span>
          {copied === '__all__' ? t('results.copied') : t('results.copyAll')}
        </Button>

        <div className="flex max-h-120 flex-col gap-4 overflow-y-auto pr-1">
          {rows.map((row) => (
            <div className="flex items-start gap-2" key={row.key}>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => copyOne(row)}
                title={t('results.copyValue')}
                aria-label={`${t('results.copyValue')}: ${row.label}`}
                className="mt-0.5 rounded-sm p-0 text-muted hover:bg-transparent hover:text-ink focus-visible:text-ink focus-visible:outline-none"
              >
                {copyIcon(row.key)}
              </Button>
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
