import { z } from 'zod';
import type { ApiSuccessResponse, ApiErrorResponse } from './responses';

export interface Source {
  id: string;
  url: string;
  domain: string | null;
  title: string | null;
  publisher: string | null;
  kind: 'official' | 'media' | 'factcheck' | 'ugc' | 'social';
  published_at: string | null;
  fetched_at: string;
  content_hash: string | null;
  license_note: string | null;
  created_at: string;
}

export interface SourceWithStats extends Source {
  entry_count: number;
  credibility_distribution: {
    A: number;
    B: number;
    C: number;
    D: number;
  };
}

export const SourceKindSchema = z.enum([
  'official',
  'media',
  'factcheck',
  'ugc',
  'social',
]);

export const SourceSchema = z.object({
  id: z.string().uuid(),
  url: z.string().url(),
  domain: z.string().nullable(),
  title: z.string().nullable(),
  publisher: z.string().nullable(),
  kind: SourceKindSchema,
  published_at: z.string().nullable(),
  fetched_at: z.string(),
  content_hash: z.string().nullable(),
  license_note: z.string().nullable(),
  created_at: z.string(),
});

export interface GetSourcesQuery {
  kind?: 'official' | 'media' | 'factcheck' | 'ugc' | 'social';
  domain?: string;
  limit?: number;
}

export const GetSourcesQuerySchema = z.object({
  kind: SourceKindSchema.optional(),
  domain: z.string().optional(),
  limit: z.number().int().min(1).max(100).optional(),
});

/**
 * Response untuk GET /api/sources
 * @example
 * {
 *   "data": [
 *     {
 *       "id": "123e4567-e89b-12d3-a456-426614174000",
 *       "url": "https://www.bmkg.go.id/data/...",
 *       "domain": "bmkg.go.id",
 *       "title": "Data Kualitas Udara BMKG",
 *       "publisher": "BMKG",
 *       "kind": "official",
 *       "published_at": "2026-12-15T10:00:00Z",
 *       "fetched_at": "2026-12-15T12:00:00Z",
 *       "content_hash": "sha256:abc123...",
 *       "license_note": "Creative Commons Attribution 4.0",
 *       "created_at": "2026-12-15T12:00:00Z"
 *     }
 *   ]
 * }
 */
export type GetSourcesResponse = ApiSuccessResponse<Source[]>;

/**
 * GET /api/sources/[id]
 * Response untuk single source dengan stats
 * @example
 * {
 *   "data": {
 *     "id": "123e4567-e89b-12d3-a456-426614174000",
 *     "url": "https://www.bmkg.go.id/data/...",
 *     "domain": "bmkg.go.id",
 *     "title": "Data Kualitas Udara BMKG",
 *     "publisher": "BMKG",
 *     "kind": "official",
 *     "entry_count": 15,
 *     "credibility_distribution": {
 *       "A": 12,
 *       "B": 3,
 *       "C": 0,
 *       "D": 0
 *     },
 *     "created_at": "2026-12-15T12:00:00Z"
 *   }
 * }
 */
export type GetSourceByIdResponse = ApiSuccessResponse<SourceWithStats>;

export interface CreateSourceRequest {
  url: string;
  title?: string;
  publisher?: string;
  kind: 'official' | 'media' | 'factcheck' | 'ugc' | 'social';
  published_at?: string;
  license_note?: string;
}

export const CreateSourceRequestSchema = z.object({
  url: z.string().url(),
  title: z.string().optional(),
  publisher: z.string().optional(),
  kind: SourceKindSchema,
  published_at: z.string().optional(),
  license_note: z.string().optional(),
});

/**
 * Response untuk POST /api/sources
 * @example
 * {
 *   "data": {
 *     "id": "123e4567-e89b-12d3-a456-426614174000",
 *     "url": "https://www.bmkg.go.id/data/...",
 *     "created_at": "2026-12-17T12:00:00Z"
 *   }
 * }
 */
export type CreateSourceResponse = ApiSuccessResponse<{
  id: string;
  url: string;
  created_at: string;
}>;

/**
 * Error response contoh
 * @example
 * {
 *   "error": {
 *     "code": "VALIDATION_ERROR",
 *     "message": "URL tidak valid",
 *     "details": {
 *       "field": "url",
 *       "value": "not-a-url"
 *     }
 *   }
 * }
 */
export type CreateSourceErrorResponse = ApiErrorResponse;