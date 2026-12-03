import { postJson, requestJson } from './client';
import type {
  Collection,
  CollectionInfo,
  SearchRefinementRequest,
  Pipeline,
  SearchPayload,
  RetrievedDocument,
} from '../types';

const encode = (id: string) => encodeURIComponent(id);

export const listPipelines = () => requestJson<{ pipelines: Pipeline[] }>('/pipelines');

export const listCollections = () => requestJson<{ collections: Collection[] }>('/collections');

export const getCollection = (id: string) =>
  requestJson<CollectionInfo>(`/collections/${encode(id)}`);

export const searchCollection = (collectionId: string, payload: SearchPayload) =>
  postJson<{ retrievals: RetrievedDocument[] }>(
    `/collections/${encode(collectionId)}/search`,
    payload,
  );

export const trainSearchRefinement = (payload: SearchRefinementRequest) =>
  postJson<{ queries: Array<{ embedding: number[] }> }>('/search_refinement/train', {
    model_type: 'linear_probe',
    ...payload,
  });
