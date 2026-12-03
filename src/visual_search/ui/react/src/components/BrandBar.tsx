import { assetUrl, siteTitle } from '@/config';
import { LanguageSwitcher } from './LanguageSwitcher';

export function BrandBar() {
  return (
    <div className="flex items-center justify-between border-b border-line-subtle bg-canvas px-6 py-1.5">
      <div className="flex items-center gap-1">
        <img src={assetUrl('logo.svg')} alt={siteTitle()} className="h-5 w-5" />
        <span className="text-sm font-semibold tracking-wide text-ink-dim">{siteTitle()}</span>
      </div>

      <LanguageSwitcher />
    </div>
  );
}
