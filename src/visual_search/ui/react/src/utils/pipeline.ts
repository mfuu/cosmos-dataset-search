import type { Pipeline } from '@/types';

type Json = unknown;

const isRecord = (value: Json): value is Record<string, Json> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const asText = (value: Json): string | undefined => {
  if (typeof value === 'string') return value.trim() || undefined;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return undefined;
};

/** Depth-first lookup so values are found regardless of where the config nests them. */
function findByKey(value: Json, keys: string[], depth = 8): Json {
  if (depth < 0 || value == null) return undefined;
  if (Array.isArray(value)) {
    for (const item of value) {
      const hit = findByKey(item, keys, depth - 1);
      if (hit !== undefined) return hit;
    }
    return undefined;
  }
  if (!isRecord(value)) return undefined;

  for (const key of keys) {
    if (key in value) {
      const hit = asText(value[key]);
      if (hit) return hit;
    }
  }
  for (const child of Object.values(value)) {
    const hit = findByKey(child, keys, depth - 1);
    if (hit !== undefined) return hit;
  }
  return undefined;
}

/** Collect every `type` string in the config, e.g. embedder/retriever classes. */
function collectTypes(value: Json, out: string[] = [], depth = 8): string[] {
  if (depth < 0 || value == null) return out;
  if (Array.isArray(value)) {
    value.forEach((item) => collectTypes(item, out, depth - 1));
    return out;
  }
  if (!isRecord(value)) return out;
  for (const [key, child] of Object.entries(value)) {
    if (key === 'type' && typeof child === 'string') out.push(child);
    else collectTypes(child, out, depth - 1);
  }
  return out;
}

const classOf = (type: string) => type.split('.').pop() ?? type;

export interface PipelineSummary {
  description?: string;
  indexType?: string;
  modelName?: string;
  embeddingDimension?: string;
  similarity?: string;
}

/**
 * Describe a pipeline from its (arbitrary) config. Explicit config keys win;
 * otherwise values are inferred from the component graph.
 */
export function summarizePipeline(pipeline: Pipeline): PipelineSummary {
  const config = pipeline.config ?? {};
  const index = isRecord(config) && isRecord(config.index) ? config.index : config;
  const types = collectTypes(index);

  const modelClass = types.find((type) => classOf(type).endsWith('Embedder'));
  const hasVideo = types.some((type) => /video/i.test(classOf(type)));

  return {
    description: asText(findByKey(index, ['description'])),
    indexType:
      asText(findByKey(index, ['index_type', 'indexType'])) ??
      (hasVideo ? 'video-based' : undefined),
    modelName:
      asText(findByKey(index, ['model_name', 'modelName', 'embedding_model'])) ??
      (modelClass && /cosmos/i.test(modelClass) ? 'Cosmos Embed1 NIM' : undefined),
    embeddingDimension: asText(
      findByKey(index, ['embedding_dim', 'embeddingDimension', 'dimension']),
    ),
    similarity: asText(findByKey(index, ['similarity', 'metric_type', 'metricType'])),
  };
}
