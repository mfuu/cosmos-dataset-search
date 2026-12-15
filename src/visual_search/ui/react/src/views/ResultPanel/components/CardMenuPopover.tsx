import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ListTree, MoreVertical, Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/Popover';
import type { RetrievedDocument } from '@/types';

const buttonClass =
  'flex w-full items-center justify-start gap-3 rounded-md font-normal text-ink transition-colors hover:bg-ink/10 focus-visible:bg-ink/10 focus-visible:outline-none';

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
        <Button
          type="button"
          variant="ghost"
          size="xs"
          aria-label={t('results.more')}
          className="text-ink-soft/75 hover:bg-ink/5 hover:text-ink data-[state=open]:bg-surface-hover data-[state=open]:text-ink"
        >
          <MoreVertical className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={4}
        collisionPadding={8}
        onOpenAutoFocus={(event) => event.preventDefault()}
        className="w-52 bg-surface-menu p-1"
      >
        <Button
          type="button"
          variant="ghost"
          onClick={() => pick(onOpenMetadata)}
          className={buttonClass}
        >
          <ListTree className="h-4 w-4 shrink-0" /> {t('results.metadata')}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => pick(() => onUseWithSearch(doc))}
          disabled={!doc.asset_url}
          className={buttonClass}
        >
          <Search className="h-4 w-4 shrink-0" /> {t('results.useWithSearch')}
        </Button>
      </PopoverContent>
    </Popover>
  );
}
