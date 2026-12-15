import { useTranslation } from 'react-i18next';
import { Languages } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '@/i18n';
import { assetUrl, siteBrand } from '@/config';

function LanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const base = i18n.language.split('-')[0].toLowerCase();
  const current = SUPPORTED_LANGUAGES.find((l) => l.code === base)?.code ?? 'en';

  return (
    <label className="flex items-center gap-1 text-xs text-ink-dim" title={t('language.label')}>
      <Languages className="h-3.5 w-3.5" />
      <select
        aria-label={t('language.label')}
        value={current}
        onChange={(e) => i18n.changeLanguage(e.target.value)}
        className="cursor-pointer border-0 bg-transparent py-1 text-xs text-ink-dim outline-none"
      >
        {SUPPORTED_LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code} className="bg-panel">
            {lang.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Header() {
  return (
    <div className="flex items-center justify-between border-b border-line-subtle bg-canvas px-6 py-1.5">
      <div className="flex items-center gap-1">
        <img src={assetUrl('logo.svg')} alt={siteBrand()} className="h-5 w-5" />
        <span className="text-sm font-semibold tracking-wide text-ink-dim">{siteBrand()}</span>
      </div>

      <LanguageSwitcher />
    </div>
  );
}
