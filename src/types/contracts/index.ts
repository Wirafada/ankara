import { z } from 'zod';
import type { ApiSuccessResponse, ApiErrorResponse } from './responses';

export interface IndexSnapshot {
  id: string;
  region_id: string;
  aspect: 'udara' | 'hutan_gambut' | 'air_laut' | 'satwa' | 'sosial' | 'ekonomi' | null;
  value: number; 
  source_count: number;
  computed_at: string;
  metadata: Record<string, unknown> | null;
}

export interface IndexBreakdown {
  aspect: 'udara' | 'hutan_gambut' | 'air_laut' | 'satwa' | 'sosial' | 'ekonomi';
  value: number; 
  weight: number;
  weighted_value: number;
  indicator_count: number;
  status: 'excellent' | 'good' | 'fair' | 'poor' | 'critical';
}

export interface IndexDetail {
  region_id: string;
  region_name: string;
  total_value: number; // 0-100 (total dari semua aspek)
  computed_at: string;
  breakdown: IndexBreakdown[];
}

export const AspectSchema = z.enum([
  'udara',
  'hutan_gambut',
  'air_laut',
  'satwa',
  'sosial',
  'ekonomi',
]);

export const IndexSnapshotSchema = z.object({
  id: z.string(),
  region_id: z.string(),
  aspect: AspectSchema.nullable(),
  value: z.number().min(0).max(100),
  source_count: z.number().int().min(0),
  computed_at: z.string(),
  metadata: z.record(z.string(), z.unknown()).nullable(),
});

export interface GetIndexQuery {
  region_id?: string;
  aspect?: 'udara' | 'hutan_gambut' | 'air_laut' | 'satwa' | 'sosial' | 'ekonomi';
  latest_only?: boolean;
}

export const GetIndexQuerySchema = z.object({
  region_id: z.string().optional(),
  aspect: AspectSchema.optional(),
  latest_only: z.boolean().optional(),
});

/**
 * Response untuk GET /api/index
 * @example
 * {
 *   "data": [
 *     {
 *       "id": "123e4567-e89b-12d3-a456-426614174000",
 *       "region_id": "kalimantan-tengah",
 *       "aspect": null,
 *       "value": 67.5,
 *       "source_count": 15,
 *       "computed_at": "2026-12-17T12:00:00Z",
 *       "metadata": {
 *         "computation_method": "weighted_average",
 *         "total_indicators": 17
 *       }
 *     }
 *   ]
 * }
 */
export type GetIndexResponse = ApiSuccessResponse<IndexSnapshot[]>;

/**
 * GET /api/index/[region_id]/detail
 * Response dengan breakdown per aspek
 * @example
 * {
 *   "data": {
 *     "region_id": "kalimantan-tengah",
 *     "region_name": "Kalimantan Tengah",
 *     "total_value": 67.5,
 *     "computed_at": "2026-12-17T12:00:00Z",
 *     "breakdown": [
 *       {
 *         "aspect": "udara",
 *         "value": 75.0,
 *         "weight": 0.1667,
 *         "weighted_value": 12.5,
 *         "indicator_count": 3,
 *         "status": "good"
 *       },
 *       {
 *         "aspect": "hutan_gambut",
 *         "value": 60.0,
 *         "weight": 0.1667,
 *         "weighted_value": 10.0,
 *         "indicator_count": 4,
 *         "status": "fair"
 *       }
 *     ]
 *   }
 * }
 */
export type GetIndexDetailResponse = ApiSuccessResponse<IndexDetail>;

/**
 * Error response contoh
 * @example
 * {
 *   "error": {
 *     "code": "NOT_FOUND",
 *     "message": "Index snapshot untuk region 'invalid-id' tidak ditemukan",
 *     "details": {
 *       "region_id": "invalid-id"
 *     }
 *   }
 * }
 */
export type GetIndexErrorResponse = ApiErrorResponse;