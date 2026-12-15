import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Field, Input, Textarea } from '@/components/ui/Field';
import { Video } from '@/components/ui/Video';
import { FilePicker } from './FilePicker';
import { getFileNameFromUrl } from '@/utils/files';
import { PatchSearchForm, SearchForm } from '@/types';

export interface FormProps {
  form: SearchForm;
  onFormChange: PatchSearchForm;
}

function WeightedQueryInput({ form, onFormChange }: FormProps) {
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

function TextQueryInput({ form, onFormChange }: FormProps) {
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

function VideoQueryInput({ form, onFormChange }: FormProps) {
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

  const clearVideoSelection = () => {
    onFormChange('videoFile', null);
    onFormChange('videoQuery', '');
    onFormChange('previewUrl', '');
  };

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
          if (!file) {
            clearVideoSelection();
            return;
          }
          onFormChange('videoFile', file);
          onFormChange('videoQuery', '');
          onFormChange('previewUrl', '');
        }}
        onRemove={clearVideoSelection}
      />
    </div>
  );
}

function EmbeddingQueryInput({ form, onFormChange }: FormProps) {
  const { t } = useTranslation();
  return (
    <FilePicker
      name={form.embeddingFile?.name}
      accept=".csv"
      uploadLabel={t('query.uploadEmbedding')}
      onFileChange={(file) => onFormChange('embeddingFile', file)}
      onRemove={() => onFormChange('embeddingFile', null)}
    />
  );
}

export function QueryInput({ form, onFormChange }: FormProps) {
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
