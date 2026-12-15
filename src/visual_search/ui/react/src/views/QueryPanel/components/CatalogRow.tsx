import { useTranslation } from 'react-i18next';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { DetailsPopover } from './DetailsPopover';

interface Props {
  value: string;
  onChange: (value: string) => void;
  detailsTitle: string;
  loadDetails: () => Promise<Array<[string, string]>>;
  ariaLabel: string;
  items: Array<{ value: string; label: string; title?: string }>;
  placeholder: string;
}

export function CatalogRow({
  value,
  onChange,
  detailsTitle,
  loadDetails,
  ariaLabel,
  items,
  placeholder,
}: Props) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={ariaLabel} className="h-auto w-auto min-w-0 w-full shrink">
          <span className="min-w-0 truncate text-left">
            <SelectValue placeholder={placeholder} />
          </span>
        </SelectTrigger>
        <SelectContent className="min-w-56">
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value} title={item.title}>
              {item.label}
            </SelectItem>
          ))}
          {items.length === 0 && (
            <div className="flex h-10 items-center justify-center text-sm text-muted">
              {t('results.noData')}
            </div>
          )}
        </SelectContent>
      </Select>
      <DetailsPopover title={detailsTitle} loadRows={loadDetails} />
    </div>
  );
}
