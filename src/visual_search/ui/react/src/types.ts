export type QueryMode = 'text' | 'weighted' | 'video' | 'embedding';

export interface Pipeline {
  id: string;
  enabled: boolean;
  missing: string[];
  config?: Record<string, unknown> | null;
}

export interface Collection {
  id: string;
  name: string;
  pipeline: string;
  created_at: string;
  tags?: Record<string, unknown> | null;
  cameras?: string | null;
}

export interface CollectionInfo {
  collection: Collection;
  total_documents_count: number;
}

export interface RetrievedDocument {
  id: string;
  collection_id: string;
  asset_url: string | null;
  content: string;
  score: number | null;
  mime_type: string;
  metadata: Record<string, unknown> | null;
  embedding: number[] | null;
}

export type Feedback = boolean | undefined;
export type FeedbackMap = Record<string, Feedback>;

export type WeightedQuery = Record<string, unknown> & {
  text: string;
  weight: number;
};

export type QueryPayload = Record<string, unknown> | Array<Record<string, unknown>>;

export interface SearchPayload {
  query: QueryPayload;
  top_k: number;
  reconstruct?: boolean;
  search_params?: Record<string, unknown>;
  filters?: Record<string, unknown>;
  generate_asset_url?: boolean;
  clf?: Record<string, unknown>;
}

export type SearchRefinementMode = 'linear_probe' | 'linear_classifier';

export interface SearchRefinementRequest {
  model_type?: SearchRefinementMode;
  grounding_queries: Array<Record<string, unknown>>;
  labels: Array<{
    collection_name: string;
    labelled_documents: Record<string, boolean>;
  }>;
}

export interface SearchForm {
  mode: QueryMode;
  text: string;
  scene: string;
  object: string;
  action: string;
  activity: string;
  details: string;
  videoFile: File | null;
  videoQuery: string;
  previewUrl: string;
  embeddingFile: File | null;
  topK: number;
  metadataFilter: string;
}

export type PatchSearchForm = <K extends keyof SearchForm>(key: K, value: SearchForm[K]) => void;
