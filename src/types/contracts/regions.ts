import { z } from 'zod';
import type { ApiSuccessResponse, ApiErrorResponse, ApiEmptyResponse } from './responses';

export interface Region {
  id: string;
  name: string;
  bps_code: string | null;
  level: 'province' | 'kabupaten' | 'kota';
  parent_id: string | null;
  centroid_lat: number | null;
  centroid_lng: number | null;
  bbox: {
    north: number;
    south: number;
    east: number;
    west: number;
  } | null;
  population: number | null;
  is_mvp: boolean;
  created_at: string;
}

export interface RegionWithChildren extends Region {
  children: Region[];
}

export interface RegionWithIndex extends Region {
  latest_index: {
    value: number;
    computed_at: string;
  } | null;
}

export const RegionSchema = z.object({
  id: z.string(),
  name: z.string(),
  bps_code: z.string().nullable(),
  level: z.enum(['province', 'kabupaten', 'kota']),
  parent_id: z.string().nullable(),
  centroid_lat: z.number().nullable(),
  centroid_lng: z.number().nullable(),
  bbox: z.object({
    north: z.number(),
    south: z.number(),
    east: z.number(),
    west: z.number(),
  }).nullable(),
  population: z.number().int().nullable(),
  is_mvp: z.boolean(),
  created_at: z.string(),
});

export interface GetRegionsQuery {
  mvp_only?: boolean;
  level?: 'province' | 'kabupaten' | 'kota';
  parent_id?: string;
  with_index?: boolean;
}

export const GetRegionsQuerySchema = z.object({
  mvp_only: z.boolean().optional(),
  level: z.enum(['province', 'kabupaten', 'kota']).optional(),
  parent_id: z.string().optional(),
  with_index: z.boolean().optional(),
});

/**
 * Response untuk GET /api/regions
 * @example
 * {
 *   "data": [
 *     {
 *       "id": "kalimantan-tengah",
 *       "name": "Kalimantan Tengah",
 *       "bps_code": "62",
 *       "level": "province",
 *       "parent_id": null,
 *       "centroid_lat": -1.6814,
 *       "centroid_lng": 113.3823,
 *       "bbox": {
 *         "north": -0.5,
 *         "south": -3.5,
 *         "east": 115.0,
 *         "west": 110.0
 *       },
 *       "population": 2669969,
 *       "is_mvp": true,
 *       "created_at": "2026-12-17T00:00:00Z"
 *     }
 *   ]
 * }
 */
export type GetRegionsResponse = ApiSuccessResponse<Region[]>;

/**
 * GET /api/regions/[id]
 * Response untuk single region
 * @example
 * {
 *   "data": {
 *     "id": "kalimantan-tengah",
 *     "name": "Kalimantan Tengah",
 *     "latest_index": {
 *       "value": 67.5,
 *       "computed_at": "2026-12-17T12:00:00Z"
 *     }
 *   }
 * }
 */
export type GetRegionByIdResponse = ApiSuccessResponse<RegionWithIndex>;

/**
 * Error response contoh
 * @example
 * {
 *   "error": {
 *     "code": "NOT_FOUND",
 *     "message": "Region dengan ID 'invalid-id' tidak ditemukan",
 *     "details": {
 *       "region_id": "invalid-id"
 *     }
 *   }
 * }
 */
export type GetRegionErrorResponse = ApiErrorResponse;

/**
 * Empty response ketika filter tidak match
 * @example
 * {
 *   "data": []
 * }
 */
export type GetRegionsEmptyResponse = ApiEmptyResponse;