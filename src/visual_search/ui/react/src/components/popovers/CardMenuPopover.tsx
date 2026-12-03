import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ListTree, MoreVertical, Search } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import type { RetrievedDocument } from '@/types';

const buttonClass =
  'flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm text-ink transition-colors hover:bg-ink/10 focus-visible:bg-ink/10 focus-visible:outline-none';

interface Props {
  doc: RetrievedDocument;
  onOpenMetadata: () => void;
  onUseWithSearch: (doc: RetrievedDocument) => void;
}

export function CardMenuPopover({ doc, onOpenMetadata, onUseWithSearch }: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  const pick = (action: () => void) => {
    setOpen(false);
    action();
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          aria-label={t('results.more')}
          className="flex h-8 w-8 items-center justify-center rounded-md text-ink-soft/75 transition-colors hover:bg-ink/5 hover:text-ink data-[state=open]:bg-surface-hover data-[state=open]:text-ink"
        >
          <MoreVertical className="h-4 w-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={4}
        collisionPadding={8}
        onOpenAutoFocus={(event) => event.preventDefault()}
        className="w-52 bg-surface-menu p-1"
      >
        <button className={buttonClass} onClick={() => pick(onOpenMetadata)}>
          <ListTree className="h-4 w-4 shrink-0" /> {t('results.metadata')}
        </button>
        <button
          className={buttonClass}
          onClick={() => pick(() => onUseWithSearch(doc))}
          disabled={!doc.asset_url}
        >
          <Search className="h-4 w-4 shrink-0" /> {t('results.useWithSearch')}
        </button>
      </PopoverContent>
    </Popover>
  );
}
