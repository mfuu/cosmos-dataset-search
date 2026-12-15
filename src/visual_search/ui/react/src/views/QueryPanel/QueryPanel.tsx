import { useTranslation } from 'react-i18next';
import { LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Slider } from '@/components/ui/Slider';
import { Field, Input, Textarea } from '@/components/ui/Field';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { QueryInput } from './components/QueryInput';
import { CatalogRow } from './components/CatalogRow';
import { useCatalogDetails } from './hooks/useCatalogDetails';
import { useQueryActions } from './hooks/useQueryActions';
import { useSession } from '@/context/session';
import { weightedQueryEnabled } from '@/config';
import type { QueryMode } from '@/types';

const TOP_K_TICKS = Array.from({ length: 10 }, (_, i) => (i + 1) * 10);

const METADATA_EXAMPLE = `{
  "field": "camera_type",
  "operator": "in",
  "value": ["Front"]
}`;

const MODES: Array<{ value: QueryMode; labelKey: string }> = [
  { value: 'weighted', labelKey: 'query.weighted' },
  { value: 'text', labelKey: 'query.text' },
  { value: 'video', labelKey: 'query.video' },
  { value: 'embedding', labelKey: 'query.embedding' },
];

const getAvailableModes = () => {
  if (weightedQueryEnabled()) {
    return MODES;
  }
  return MODES.filter((mode) => mode.value !== 'weighted');
};

export function QueryPanel() {
  const { t } = useTranslation();
  const availableModes = getAvailableModes();

  const {
    pipelines,
    pipeline,
    setPipeline,
    collections,
    collectionId,
    setCollectionId,
    form,
    patchForm,
    busy,
  } = useSession();
  const { loadCollectionDetails, loadPipelineDetails } = useCatalogDetails();
  const { runSearch, resetSearch } = useQueryActions();

  return (
    <aside className="sidebar min-h-0 overflow-y-auto border-b border-line-subtle px-6 py-5 sm:border-b-0 sm:border-r">
      <div className="mb-3 shrink-0 border-b border-line-subtle pb-3">
        <h2 className="text-xl font-bold leading-none tracking-tight">{t('catalog.input')}</h2>
      </div>

      <div className="mb-4">
        <CatalogRow
          value={pipeline}
          onChange={setPipeline}
          detailsTitle={t('dialogs.pipelineDetails')}
          loadDetails={loadPipelineDetails}
          ariaLabel={t('catalog.pipeline')}
          placeholder={t('catalog.selectPipeline')}
          items={pipelines.map((p) => {
            const id = p.id || '';
            return { value: id, label: id };
          })}
        />
        <CatalogRow
          value={collectionId}
          onChange={setCollectionId}
          detailsTitle={t('dialogs.collectionDetails')}
          loadDetails={loadCollectionDetails}
          ariaLabel={t('catalog.collections')}
          placeholder={t('catalog.selectCollection')}
          items={collections.map((c) => ({ value: c.id, label: c.name, title: c.name }))}
        />
      </div>

      <section className="mb-4 rounded-xl border border-line-subtle bg-panel p-4">
        <Field
          label={
            <>
              {t('query.type')}
              <span className="text-danger-accent" title={t('query.required')}>
                *
              </span>
            </>
          }
          hint={t('query.typeHint')}
        >
          <Tabs
            value={form.mode}
            onValueChange={(v) => patchForm('mode', v as QueryMode)}
            className="mb-3"
          >
            <TabsList className="overflow-auto">
              {availableModes.map(({ value, labelKey }) => (
                <TabsTrigger key={value} value={value}>
                  {t(labelKey)}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <QueryInput form={form} onFormChange={patchForm} />
        </Field>
      </section>

      <Field label={t('query.topK')} hint={t('query.topKHint')} className="mb-4">
        <div className="flex items-start gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex h-6 items-center">
              <Slider
                className="flex-1"
                min={10}
                max={100}
                step={10}
                value={[form.topK]}
                onValueChange={([v]) => patchForm('topK', v)}
              />
            </div>
            <div className="mt-1 flex justify-between text-2xs text-muted">
              {TOP_K_TICKS.map((n) => (
                <span key={n}>{n}</span>
              ))}
            </div>
          </div>
          <Input
            type="number"
            min={1}
            max={100}
            value={form.topK}
            onChange={(e) => patchForm('topK', Number(e.target.value))}
            className="h-10 w-16 shrink-0 px-2 text-center text-sm"
          />
        </div>
      </Field>

      <Field label={t('query.metadataFilters')} hint={t('query.metadataHint')} className="mb-4">
        <Textarea
          rows={8}
          value={form.metadataFilter}
          onChange={(e) => patchForm('metadataFilter', e.target.value)}
          placeholder={`${t('query.metadataPlaceholder')}\n${METADATA_EXAMPLE}`}
        />
      </Field>

      <div className="flex items-center justify-end gap-4">
        <Button
          variant="ghost"
          size="lg"
          onClick={resetSearch}
          className="rounded-lg font-bold text-brand hover:bg-brand/10 hover:text-brand"
        >
          {t('query.reset')}
        </Button>
        <Button size="lg" onClick={runSearch} disabled={busy} className="rounded-lg font-bold">
          {busy && <LoaderCircle className="size-4 animate-spin" />}
          {t('query.run')}
        </Button>
      </div>
    </aside>
  );
}
