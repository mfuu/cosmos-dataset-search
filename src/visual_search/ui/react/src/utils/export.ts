import type { RetrievedDocument } from '@/types';
import { downloadBlob, readEmbedding } from './files';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function utcStamp(date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return [
    date.getUTCFullYear(),
    MONTHS[date.getUTCMonth()],
    pad(date.getUTCDate()),
    pad(date.getUTCHours()),
    pad(date.getUTCMinutes()),
    pad(date.getUTCSeconds()),
  ].join('-');
}

const escapeCell = (value: unknown): string => `"${String(value ?? '').replace(/"/g, '""')}"`;

export function buildCsv(documents: RetrievedDocument[], includeEmbeddings: boolean): string {
  if (!documents.length) return '';

  const rows = documents.map((doc) => ({
    id: doc.id,
    score: doc.score,
    content: doc.content,
    asset_url: doc.asset_url,
    metadata: JSON.stringify(doc.metadata),
    ...(includeEmbeddings ? { embedding: JSON.stringify(doc.embedding) } : {}),
  }));
  const header = Object.keys(rows[0]).join(',');
  const body = rows.map((row) => Object.values(row).map(escapeCell).join(','));
  return [header, ...body].join('\n');
}

export function downloadCsv(documents: RetrievedDocument[], includeEmbeddings: boolean) {
  downloadBlob(
    new Blob([buildCsv(documents, includeEmbeddings)], {
      type: 'text/csv;charset=utf-8',
    }),
    'search_results.csv',
  );
}

export function downloadEmbeddings(documents: RetrievedDocument[]) {
  const vectors = documents.map((doc) => doc.embedding).filter((v): v is number[] => Boolean(v));
  downloadBlob(
    new Blob([JSON.stringify(vectors)], { type: 'application/json' }),
    'embeddings.json',
  );
}

export function embeddingCsv(embedding: number[]): string {
  return embedding.join(',');
}

export function probeEmbeddingFilename(date = new Date()): string {
  return `embedding_trained_linear_probe_${utcStamp(date)}.csv`;
}

export async function downloadQueryEmbedding(file: File | null): Promise<void> {
  if (!file) return;

  const embedding = await readEmbedding(file);
  downloadBlob(
    new Blob([embeddingCsv(embedding)], { type: 'text/csv;charset=utf-8' }),
    probeEmbeddingFilename(),
  );
}
