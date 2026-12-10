import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LoaderCircle, Upload, X } from 'lucide-react';
import { Button } from './ui/button';

import { DetailsPopover } from './popovers/DetailsPopover';
import { Field, Input, Textarea } from './ui/field';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Slider } from './ui/slider';
import { Video } from './ui/video';
import { Tabs, TabsList, TabsTrigger } from './ui/tabs';
import { weightedQueryEnabled } from '@/config';
import { getFileNameFromUrl } from '@/utils/files';
import type { SearchForm } from '@/hooks/useSearch';
import type { Collection, Pipeline, QueryMode } from '@/types';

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

interface Props {
  pipelines: Pipeline[];
  pipeline: string;
  onPipelineChange: (name: string) => void;
  loadPipelineDetails: () => Promise<Array<[string, string]>>;

  collections: Collection[];
  collectionId: string;
  onCollectionChange: (id: string) => void;
  loadCollectionDetails: () => Promise<Array<[string, string]>>;

  form: SearchForm;
  onFormChange: <K extends keyof SearchForm>(key: K, value: SearchForm[K]) => void;

  busy: boolean;
  onRun: () => void;
  onReset: () => void;
}

function CatalogRow({
  value,
  onChange,
  detailsTitle,
  loadDetails,
  ariaLabel,
  items,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  detailsTitle: string;
  loadDetails: () => Promise<Array<[string, string]>>;
  ariaLabel: string;
  items: Array<{ value: string; label: string; title?: string }>;
  placeholder: string;
}) {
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

function TextQueryInput({ form, onFormChange }: Pick<Props, 'form' | 'onFormChange'>) {
  const { t } = useTranslation();
  return (
    <>
      <Textarea
        rows={3}
        maxLength={1000}
        placeholder={t('query.textHint')}
        value={form.text}
        onChange={(e) => onFormChange('text', e.target.value)}
        className="resize-none"
      />
      <div className="text-right text-2xs text-muted">{form.text.length}/1000</div>
    </>
  );
}

function WeightedQueryInput({ form, onFormChange }: Pick<Props, 'form' | 'onFormChange'>) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm leading-relaxed text-muted">{t('query.weightedHint')}</p>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t('query.scene')}>
          <Input
            maxLength={200}
            placeholder={t('query.scenePlaceholder')}
            value={form.scene}
            onChange={(e) => onFormChange('scene', e.target.value)}
          />
        </Field>
        <Field label={t('query.object')}>
          <Input
            maxLength={200}
            placeholder={t('query.objectPlaceholder')}
            value={form.object}
            onChange={(e) => onFormChange('object', e.target.value)}
          />
        </Field>
        <Field label={t('query.action')}>
          <Input
            maxLength={200}
            placeholder={t('query.actionPlaceholder')}
            value={form.action}
            onChange={(e) => onFormChange('action', e.target.value)}
          />
        </Field>
        <Field label={t('query.activity')}>
          <Input
            maxLength={200}
            placeholder={t('query.activityPlaceholder')}
            value={form.activity}
            onChange={(e) => onFormChange('activity', e.target.value)}
          />
        </Field>
      </div>
      <Field label={t('query.details')}>
        <Textarea
          rows={2}
          maxLength={500}
          placeholder={t('query.detailsPlaceholder')}
          value={form.details}
          onChange={(e) => onFormChange('details', e.target.value)}
          className="resize-none"
        />
      </Field>
    </div>
  );
}

function FilePicker({
  name,
  title,
  accept,
  uploadLabel,
  onFileChange,
  onRemove,
}: {
  name?: string;
  title?: string;
  accept: string;
  uploadLabel: string;
  onFileChange: (file: File | null) => void;
  onRemove?: () => void;
}) {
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

function VideoQueryInput({ form, onFormChange }: Pick<Props, 'form' | 'onFormChange'>) {
  const { t } = useTranslation();
  const [objectUrl, setObjectUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!form.videoFile) {
      setObjectUrl(null);
      return;
    }
    const url = URL.createObjectURL(form.videoFile);
    setObjectUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [form.videoFile]);

  const previewSrc = form.previewUrl || objectUrl;
  const shownName = form.previewUrl ? getFileNameFromUrl(form.previewUrl) : form.videoFile?.name;

  return (
    <div className="flex flex-col gap-2.5">
      {previewSrc && (
        <Video
          src={previewSrc}
          className="aspect-video rounded-md border border-line-strong bg-surface-media object-contain"
        />
      )}
      <FilePicker
        name={shownName}
        title={form.previewUrl || undefined}
        accept="video/*"
        uploadLabel={t('query.uploadVideo')}
        onFileChange={(file) => {
          onFormChange('videoFile', file);
          onFormChange('videoQuery', '');
          onFormChange('previewUrl', '');
        }}
        onRemove={() => {
          onFormChange('videoFile', null);
          onFormChange('videoQuery', '');
          onFormChange('previewUrl', '');
        }}
      />
    </div>
  );
}

function EmbeddingQueryInput({ form, onFormChange }: Pick<Props, 'form' | 'onFormChange'>) {
  const { t } = useTranslation();
  return (
    <FilePicker
      name={form.embeddingFile?.name}
      accept=".csv,.json,.txt"
      uploadLabel={t('query.uploadEmbedding')}
      onFileChange={(file) => onFormChange('embeddingFile', file)}
      onRemove={() => onFormChange('embeddingFile', null)}
    />
  );
}

function QueryInput({ form, onFormChange }: Pick<Props, 'form' | 'onFormChange'>) {
  switch (form.mode) {
    case 'weighted':
      return <WeightedQueryInput form={form} onFormChange={onFormChange} />;
    case 'text':
      return <TextQueryInput form={form} onFormChange={onFormChange} />;
    case 'video':
      return <VideoQueryInput form={form} onFormChange={onFormChange} />;
    case 'embedding':
      return <EmbeddingQueryInput form={form} onFormChange={onFormChange} />;
    default:
      return null;
  }
}

export function QueryPanel({
  pipelines,
  pipeline,
  onPipelineChange,
  loadPipelineDetails,
  collections,
  collectionId,
  onCollectionChange,
  loadCollectionDetails,
  form,
  onFormChange,
  busy,
  onRun,
  onReset,
}: Props) {
  const { t } = useTranslation();
  const availableModes = getAvailableModes();

  return (
    <aside className="sidebar min-h-0 overflow-y-auto border-b border-line-subtle px-6 py-5 sm:border-b-0 sm:border-r">
      <div className="mb-3 shrink-0 border-b border-line-subtle pb-3">
        <h2 className="text-xl font-bold leading-none tracking-tight">{t('catalog.input')}</h2>
      </div>

      <div className="mb-4">
        <CatalogRow
          value={pipeline}
          onChange={onPipelineChange}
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
          onChange={onCollectionChange}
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
            onValueChange={(v) => onFormChange('mode', v as QueryMode)}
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
          <QueryInput form={form} onFormChange={onFormChange} />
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
                onValueChange={([v]) => onFormChange('topK', v)}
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
            onChange={(e) => onFormChange('topK', Number(e.target.value))}
            className="h-10 w-16 shrink-0 px-2 text-center text-sm"
          />
        </div>
      </Field>

      <Field label={t('query.metadataFilters')} hint={t('query.metadataHint')} className="mb-4">
        <Textarea
          rows={8}
          value={form.metadataFilter}
          onChange={(e) => onFormChange('metadataFilter', e.target.value)}
          placeholder={`${t('query.metadataPlaceholder')}\n${METADATA_EXAMPLE}`}
        />
      </Field>

      <div className="flex items-center justify-end gap-4">
        <Button
          variant="ghost"
          size="lg"
          onClick={onReset}
          className="rounded-lg font-bold text-brand hover:bg-brand/10 hover:text-brand"
        >
          {t('query.reset')}
        </Button>
        <Button size="lg" onClick={onRun} disabled={busy} className="rounded-lg font-bold">
          {busy && <LoaderCircle className="size-4 animate-spin" />}
          {t('query.run')}
        </Button>
      </div>
    </aside>
  );
}
