import { z } from 'zod';
import type { ApiSuccessResponse, ApiErrorResponse, ApiEmptyResponse } from './responses';

export interface CitizenReport {
  id: string;
  user_id: string | null;
  region_id: string;
  lat_round: number | null;
  lng_round: number | null;
  text: string;
  photo_path: string | null;
  status: 'pending' | 'verified' | 'rejected';
  created_at: string;
}

export interface CitizenReportWithDetails extends CitizenReport {
  region_name: string;
  user_display_name?: string;
  photo_url?: string;
}

export interface CitizenReportListItem {
  id: string;
  region_id: string;
  region_name: string;
  text_preview: string; 
  photo_url?: string;
  status: 'pending' | 'verified' | 'rejected';
  created_at: string;
}

export interface GetCitizenReportsQuery {
  region_id?: string;
  status?: 'pending' | 'verified' | 'rejected';
  user_id?: string;
  date_from?: string; 
  date_to?: string;   
  page?: number;
  per_page?: number;
}

export interface CreateCitizenReportRequest {
  region_id: string;
  lat_round?: number;
  lng_round?: number;
  text: string;
  photo_base64?: string; 
}

export interface UpdateCitizenReportStatusRequest {
  status: 'verified' | 'rejected';
  reason?: string;
}

/**
 * @example Success - List of citizen reports
 * {
 *   "data": [
 *     {
 *       "id": "123e4567-e89b-12d3-a456-426614174000",
 *       "region_id": "3273",
 *       "region_name": "Kota Bandung",
 *       "text_preview": "Banjir di Jl. Soekarno-Hatta setinggi 50cm. Sudah 3 jam tidak surut. Warga mulai mengungsi...",
 *       "photo_url": "https://storage.ankara.id/reports/123e4567.jpg",
 *       "status": "pending",
 *       "created_at": "2024-12-20T14:30:00Z"
 *     },
 *     {
 *       "id": "456e7890-a12b-34c5-d678-9e0f1a2b3c4d",
 *       "region_id": "1471",
 *       "region_name": "Kota Jakarta Selatan",
 *       "text_preview": "Polusi udara sangat buruk. Jarak pandang kurang dari 500m. Banyak warga batuk-batuk.",
 *       "status": "verified",
 *       "created_at": "2024-12-20T13:15:00Z"
 *     }
 *   ],
 *   "meta": {
 *     "page": 1,
 *     "per_page": 20,
 *     "total": 47
 *   }
 * }
 * 
 * @example Empty - No reports found
 * { "data": [] }
 * 
 * @example Error - Invalid region
 * {
 *   "error": {
 *     "code": "NOT_FOUND",
 *     "message": "Region not found",
 *     "details": {
 *       "region_id": "9999"
 *     }
 *   }
 * }
 */
export type GetCitizenReportsResponse = 
  | ApiSuccessResponse<CitizenReportListItem[]>
  | ApiEmptyResponse
  | ApiErrorResponse;

/**
 * @example Success - Single citizen report detail
 * {
 *   "data": {
 *     "id": "123e4567-e89b-12d3-a456-426614174000",
 *     "user_id": "789abcde-f012-3456-7890-abcdef123456",
 *     "region_id": "3273",
 *     "region_name": "Kota Bandung",
 *     "lat_round": -6.92,
 *     "lng_round": 107.61,
 *     "text": "Banjir di Jl. Soekarno-Hatta setinggi 50cm. Sudah 3 jam tidak surut. Warga mulai mengungsi ke masjid terdekat. Butuh bantuan pompa air dan perahu karet.",
 *     "photo_path": "reports/123e4567.jpg",
 *     "photo_url": "https://storage.ankara.id/reports/123e4567.jpg",
 *     "status": "pending",
 *     "user_display_name": "Ahmad Fauzi",
 *     "created_at": "2024-12-20T14:30:00Z"
 *   }
 * }
 * 
 * @example Error - Not found
 * {
 *   "error": {
 *     "code": "NOT_FOUND",
 *     "message": "Citizen report not found"
 *   }
 * }
 */
export type GetCitizenReportByIdResponse = 
  | ApiSuccessResponse<CitizenReportWithDetails>
  | ApiErrorResponse;

/**
 * @example Success - Report created
 * {
 *   "data": {
 *     "id": "123e4567-e89b-12d3-a456-426614174000",
 *     "user_id": "789abcde-f012-3456-7890-abcdef123456",
 *     "region_id": "3273",
 *     "lat_round": -6.92,
 *     "lng_round": 107.61,
 *     "text": "Banjir di Jl. Soekarno-Hatta setinggi 50cm",
 *     "photo_path": "reports/123e4567.jpg",
 *     "status": "pending",
 *     "created_at": "2024-12-20T14:30:00Z"
 *   }
 * }
 * 
 * @example Error - Validation failed
 * {
 *   "error": {
 *     "code": "VALIDATION_ERROR",
 *     "message": "Text is required",
 *     "details": {
 *       "field": "text",
 *       "issue": "Text must be at least 10 characters"
 *     }
 *   }
 * }
 * 
 * @example Error - Photo too large
 * {
 *   "error": {
 *     "code": "PAYLOAD_TOO_LARGE",
 *     "message": "Photo size exceeds 5MB limit",
 *     "details": {
 *       "max_size_mb": 5,
 *       "received_size_mb": 8.3
 *     }
 *   }
 * }
 */
export type CreateCitizenReportResponse = 
  | ApiSuccessResponse<CitizenReport>
  | ApiErrorResponse;

/**
 * @example Success - Status updated to verified
 * {
 *   "data": {
 *     "id": "123e4567-e89b-12d3-a456-426614174000",
 *     "user_id": "789abcde-f012-3456-7890-abcdef123456",
 *     "region_id": "3273",
 *     "lat_round": -6.92,
 *     "lng_round": 107.61,
 *     "text": "Banjir di Jl. Soekarno-Hatta setinggi 50cm",
 *     "photo_path": "reports/123e4567.jpg",
 *     "status": "verified",
 *     "created_at": "2024-12-20T14:30:00Z"
 *   }
 * }
 * 
 * @example Success - Status updated to rejected
 * {
 *   "data": {
 *     "id": "456e7890-a12b-34c5-d678-9e0f1a2b3c4d",
 *     "status": "rejected",
 *     "created_at": "2024-12-20T13:15:00Z"
 *   }
 * }
 * 
 * @example Error - Forbidden (not moderator)
 * {
 *   "error": {
 *     "code": "FORBIDDEN",
 *     "message": "Only moderators can update report status"
 *   }
 * }
 */
export type UpdateCitizenReportStatusResponse = 
  | ApiSuccessResponse<CitizenReport>
  | ApiErrorResponse;

export const CitizenReportSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid().nullable(),
  region_id: z.string(),
  lat_round: z.number().min(-90).max(90).nullable(),
  lng_round: z.number().min(-180).max(180).nullable(),
  text: z.string().min(1),
  photo_path: z.string().nullable(),
  status: z.enum(['pending', 'verified', 'rejected']),
  created_at: z.string().datetime(),
});

export const GetCitizenReportsQuerySchema = z.object({
  region_id: z.string().optional(),
  status: z.enum(['pending', 'verified', 'rejected']).optional(),
  user_id: z.string().uuid().optional(),
  date_from: z.string().datetime().optional(),
  date_to: z.string().datetime().optional(),
  page: z.number().int().min(1).default(1),
  per_page: z.number().int().min(1).max(100).default(20),
});

export const CreateCitizenReportRequestSchema = z.object({
  region_id: z.string(),
  lat_round: z.number().min(-90).max(90).optional(),
  lng_round: z.number().min(-180).max(180).optional(),
  text: z.string().min(10, 'Text must be at least 10 characters').max(2000),
  photo_base64: z.string().optional(),
});

export const UpdateCitizenReportStatusRequestSchema = z.object({
  status: z.enum(['verified', 'rejected']),
  reason: z.string().optional(),
});