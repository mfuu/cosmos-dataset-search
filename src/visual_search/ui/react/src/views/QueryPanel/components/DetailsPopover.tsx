import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MoreVertical } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/Popover';

interface Props {
  title: string;
  loadRows: () => Promise<Array<[string, string]>>;
}

export function DetailsPopover({ title, loadRows }: Props) {
  const { t } = useTranslation();

  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<Array<[string, string]> | null>(null);
  const [loading, setLoading] = useState(false);

  const handleOpenChange = async (next: boolean) => {
    setOpen(next);
    if (!next) return;

    setRows(null);
    setLoading(true);
    try {
      setRows(await loadRows());
    } finally {
      setLoading(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={(next) => handleOpenChange(next)}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          className="shrink-0 gap-1 px-1.5 font-bold text-brand hover:bg-brand/10 hover:text-brand-hover"
        >
          <MoreVertical className="h-4 w-4" /> {t('catalog.details')}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="max-w-50vw max-w-viewport p-5" collisionPadding={16}>
        <div className="mb-4 text-base font-bold text-ink">{title}</div>
        {loading || !rows ? (
          <div className="text-sm text-muted">{t('dialogs.loading')}</div>
        ) : rows.length ? (
          <div className="flex flex-col gap-3 text-sm leading-relaxed">
            {rows.map(([key, value]) => (
              <div className="flex gap-4" key={key}>
                <span className="w-40 shrink-0 text-right font-bold text-ink">{key}</span>
                <span className="min-w-0 flex-1 whitespace-pre-line break-words text-ink-dim">
                  {value}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-sm text-muted">{t('results.noData')}</div>
        )}
      </PopoverContent>
    </Popover>
  );
}
