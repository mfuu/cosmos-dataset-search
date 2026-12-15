import { useTranslation } from 'react-i18next';
import { Upload, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface Props {
  name?: string;
  title?: string;
  accept: string;
  uploadLabel: string;
  onFileChange: (file: File | null) => void;
  onRemove?: () => void;
}

export function FilePicker({ name, title, accept, uploadLabel, onFileChange, onRemove }: Props) {
  const { t } = useTranslation();
  return (
    <div className="flex w-full items-center gap-2.5 rounded-md border border-line-strong bg-surface-input py-2 px-3 text-sm hover:border-line">
      <span className="flex-1 flex items-center gap-1 overflow-hidden">
        <span className="flex-1 truncate text-muted" title={title}>
          {name ?? t('query.noFile')}
        </span>

        {name && onRemove && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onRemove}
            className="rounded p-1 text-muted hover:text-danger-accent"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </span>

      <label className="flex items-center px-2 hover:bg-brand/20 rounded-md py-2 cursor-pointer">
        <span className="flex shrink-0 items-center gap-1 font-semibold text-ink">
          <Upload className="h-3.5 w-3.5" />
          <span>{uploadLabel}</span>
        </span>
        <input
          type="file"
          accept={accept}
          hidden
          onChange={(e) => {
            onFileChange(e.target.files?.[0] ?? null);
            e.target.value = '';
          }}
        />
      </label>
    </div>
  );
}
