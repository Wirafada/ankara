import { z } from 'zod';
import type { ApiSuccessResponse, ApiErrorResponse, ApiEmptyResponse } from './responses';

export interface Entry {
  id: string;
  title: string;
  summary: string;
  aspect: 'udara' | 'hutan_gambut' | 'air_laut' | 'satwa' | 'sosial' | 'ekonomi';
  region_id: string;
  event_time: string;
  severity: number; 
  credibility: 'A' | 'B' | 'C' | 'D';
  confidence: number | null; 
  reasoning: string;
  status: 'pending' | 'approved' | 'rejected' | 'needs_edit';
  is_sensitive: boolean;
  run_id: string | null;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface EntryWithRelations extends Entry {
  region: {
    id: string;
    name: string;
  };
  sources: Array<{
    id: string;
    url: string;
    domain: string | null;
    title: string | null;
    publisher: string | null;
    kind: 'official' | 'media' | 'factcheck' | 'ugc' | 'social';
  }>;
}

export type EntryListItem = Pick<
  Entry,
  'id' | 'title' | 'summary' | 'aspect' | 'region_id' | 'event_time' | 'credibility' | 'status' | 'created_at'
> & {
  region_name: string;
  source_count: number;
};

export const CredibilitySchema = z.enum(['A', 'B', 'C', 'D']);
export const EntryStatusSchema = z.enum(['pending', 'approved', 'rejected', 'needs_edit']);

export const EntrySchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(10).max(200),
  summary: z.string().min(50).max(1000),
  aspect: z.enum(['udara', 'hutan_gambut', 'air_laut', 'satwa', 'sosial', 'ekonomi']),
  region_id: z.string(),
  event_time: z.string(),
  severity: z.number().int().min(1).max(5),
  credibility: CredibilitySchema,
  confidence: z.number().min(0).max(1).nullable(),
  reasoning: z.string().min(20),
  status: EntryStatusSchema,
  is_sensitive: z.boolean(),
  run_id: z.string().uuid().nullable(),
  approved_by: z.string().uuid().nullable(),
  approved_at: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export interface GetEntriesQuery {
  status?: 'pending' | 'approved' | 'rejected' | 'needs_edit';
  region_id?: string;
  aspect?: 'udara' | 'hutan_gambut' | 'air_laut' | 'satwa' | 'sosial' | 'ekonomi';
  credibility?: 'A' | 'B' | 'C' | 'D';
  limit?: number;
  offset?: number;
}

export const GetEntriesQuerySchema = z.object({
  status: EntryStatusSchema.optional(),
  region_id: z.string().optional(),
  aspect: z.enum(['udara', 'hutan_gambut', 'air_laut', 'satwa', 'sosial', 'ekonomi']).optional(),
  credibility: CredibilitySchema.optional(),
  limit: z.number().int().min(1).max(100).optional(),
  offset: z.number().int().min(0).optional(),
});

/**
 * Response untuk GET /api/entries
 * @example
 * {
 *   "data": [
 *     {
 *       "id": "123e4567-e89b-12d3-a456-426614174000",
 *       "title": "Kualitas udara Jakarta memburuk akibat polusi kendaraan",
 *       "summary": "Data ISPU menunjukkan konsentrasi PM2.5 mencapai 75 μg/m³...",
 *       "aspect": "udara",
 *       "region_id": "dki-jakarta",
 *       "region_name": "DKI Jakarta",
 *       "event_time": "2026-12-15T10:00:00Z",
 *       "credibility": "B",
 *       "status": "approved",
 *       "source_count": 3,
 *       "created_at": "2026-12-15T12:00:00Z"
 *     }
 *   ],
 *   "meta": {
 *     "page": 1,
 *     "limit": 20,
 *     "total": 50,
 *     "has_more": true
 *   }
 * }
 */
export type GetEntriesResponse = ApiSuccessResponse<EntryListItem[]>;

/**
 * GET /api/entries/[id]
 * Response untuk single entry dengan full details
 * @example
 * {
 *   "data": {
 *     "id": "123e4567-e89b-12d3-a456-426614174000",
 *     "title": "Kualitas udara Jakarta memburuk akibat polusi kendaraan",
 *     "summary": "Data ISPU menunjukkan konsentrasi PM2.5 mencapai 75 μg/m³...",
 *     "aspect": "udara",
 *     "region": {
 *       "id": "dki-jakarta",
 *       "name": "DKI Jakarta"
 *     },
 *     "event_time": "2026-12-15T10:00:00Z",
 *     "severity": 3,
 *     "credibility": "B",
 *     "confidence": 0.85,
 *     "reasoning": "Data dari ISPU (sumber resmi) dikonfirmasi oleh Kompas.com (media kredibel)",
 *     "status": "approved",
 *     "is_sensitive": false,
 *     "sources": [
 *       {
 *         "id": "abc123",
 *         "url": "https://ispu.menlhk.go.id/data/...",
 *         "domain": "ispu.menlhk.go.id",
 *         "title": "Data ISPU Jakarta 15 Des 2026",
 *         "publisher": "Kementerian LHK",
 *         "kind": "official"
 *       }
 *     ],
 *     "approved_by": "user-uuid",
 *     "approved_at": "2026-12-15T14:00:00Z",
 *     "created_at": "2026-12-15T12:00:00Z",
 *     "updated_at": "2026-12-15T14:00:00Z"
 *   }
 * }
 */
export type GetEntryByIdResponse = ApiSuccessResponse<EntryWithRelations>;

export interface CreateEntryRequest {
  title: string;
  summary: string;
  aspect: 'udara' | 'hutan_gambut' | 'air_laut' | 'satwa' | 'sosial' | 'ekonomi';
  region_id: string;
  event_time: string;
  severity: number; 
  credibility: 'A' | 'B' | 'C' | 'D';
  confidence?: number; 
  reasoning: string;
  source_ids: string[]; 
  is_sensitive?: boolean;
}

export const CreateEntryRequestSchema = z.object({
  title: z.string().min(10).max(200),
  summary: z.string().min(50).max(1000),
  aspect: z.enum(['udara', 'hutan_gambut', 'air_laut', 'satwa', 'sosial', 'ekonomi']),
  region_id: z.string(),
  event_time: z.string(),
  severity: z.number().int().min(1).max(5),
  credibility: CredibilitySchema,
  confidence: z.number().min(0).max(1).optional(),
  reasoning: z.string().min(20),
  source_ids: z.array(z.string().uuid()).min(1),
  is_sensitive: z.boolean().optional(),
});

/**
 * Response untuk POST /api/entries
 * @example
 * {
 *   "data": {
 *     "id": "123e4567-e89b-12d3-a456-426614174000",
 *     "status": "pending",
 *     "created_at": "2026-12-17T12:00:00Z"
 *   }
 * }
 */
export type CreateEntryResponse = ApiSuccessResponse<{
  id: string;
  status: 'pending';
  created_at: string;
}>;

/**
 * Error response contoh
 * @example
 * {
 *   "error": {
 *     "code": "VALIDATION_ERROR",
 *     "message": "Title terlalu pendek (minimal 10 karakter)",
 *     "details": {
 *       "field": "title",
 *       "value": "Test",
 *       "constraint": "minLength:10"
 *     }
 *   }
 * }
 */
export type CreateEntryErrorResponse = ApiErrorResponse;

/**
 * Empty response ketika filter tidak match
 * @example
 * {
 *   "data": []
 * }
 */
export type GetEntriesEmptyResponse = ApiEmptyResponse;
