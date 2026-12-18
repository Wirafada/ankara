import { z } from 'zod';
import type { ApiSuccessResponse, ApiErrorResponse } from './responses';

export interface Profile {
  id: string;
  display_name: string | null;
  role: 'user' | 'contributor' | 'moderator' | 'admin';
  locale: string;
  prefs: Record<string, unknown>;
  followed_regions: string[];
  created_at: string;
  updated_at: string;
}

export interface ProfileWithStats extends Profile {
  stats: {
    citizen_reports_count: number;
    entries_contributed_count: number;
    approvals_made_count: number;
  };
}

export interface PublicProfile {
  id: string;
  display_name: string | null;
  role: 'user' | 'contributor' | 'moderator' | 'admin';
  created_at: string;
}

export interface GetProfilesQuery {
  role?: 'user' | 'contributor' | 'moderator' | 'admin';
  page?: number;
  per_page?: number;
}

export interface UpdateProfileRequest {
  display_name?: string;
  locale?: string;
  prefs?: Record<string, unknown>;
  followed_regions?: string[];
}

export interface UpdateProfileRoleRequest {
  role: 'user' | 'contributor' | 'moderator' | 'admin';
  reason: string;
}

/**
 * @example Success - Current user profile
 * {
 *   "data": {
 *     "id": "789abcde-f012-3456-7890-abcdef123456",
 *     "display_name": "Ahmad Fauzi",
 *     "role": "moderator",
 *     "locale": "id",
 *     "prefs": {
 *       "theme": "dark",
 *       "notifications_enabled": true
 *     },
 *     "followed_regions": ["3273", "3201", "1471"],
 *     "created_at": "2024-11-15T08:00:00Z",
 *     "updated_at": "2024-12-20T10:30:00Z"
 *   }
 * }
 * 
 * @example Error - Unauthorized
 * {
 *   "error": {
 *     "code": "UNAUTHORIZED",
 *     "message": "Authentication required"
 *   }
 * }
 */
export type GetProfileResponse = 
  | ApiSuccessResponse<Profile>
  | ApiErrorResponse;

/**
 * @example Success - Profile with stats
 * {
 *   "data": {
 *     "id": "789abcde-f012-3456-7890-abcdef123456",
 *     "display_name": "Ahmad Fauzi",
 *     "role": "moderator",
 *     "locale": "id",
 *     "prefs": {},
 *     "followed_regions": ["3273"],
 *     "created_at": "2024-11-15T08:00:00Z",
 *     "updated_at": "2024-12-20T10:30:00Z",
 *     "stats": {
 *       "citizen_reports_count": 12,
 *       "entries_contributed_count": 0,
 *       "approvals_made_count": 47
 *     }
 *   }
 * }
 * 
 * @example Error - Not found
 * {
 *   "error": {
 *     "code": "NOT_FOUND",
 *     "message": "Profile not found"
 *   }
 * }
 */
export type GetProfileByIdResponse = 
  | ApiSuccessResponse<ProfileWithStats>
  | ApiErrorResponse;

/**
 * @example Success - List of profiles (admin only)
 * {
 *   "data": [
 *     {
 *       "id": "789abcde-f012-3456-7890-abcdef123456",
 *       "display_name": "Ahmad Fauzi",
 *       "role": "moderator",
 *       "created_at": "2024-11-15T08:00:00Z"
 *     },
 *     {
 *       "id": "123e4567-e89b-12d3-a456-426614174000",
 *       "display_name": "Siti Nurhaliza",
 *       "role": "user",
 *       "created_at": "2024-12-01T12:00:00Z"
 *     }
 *   ],
 *   "meta": {
 *     "page": 1,
 *     "per_page": 20,
 *     "total": 142
 *   }
 * }
 * 
 * @example Error - Forbidden (not admin)
 * {
 *   "error": {
 *     "code": "FORBIDDEN",
 *     "message": "Only admins can list all profiles"
 *   }
 * }
 */
export type GetProfilesResponse = 
  | ApiSuccessResponse<PublicProfile[]>
  | ApiErrorResponse;

/**
 * @example Success - Profile updated
 * {
 *   "data": {
 *     "id": "789abcde-f012-3456-7890-abcdef123456",
 *     "display_name": "Ahmad Fauzi (Updated)",
 *     "role": "moderator",
 *     "locale": "en",
 *     "prefs": {
 *       "theme": "light"
 *     },
 *     "followed_regions": ["3273", "3201"],
 *     "created_at": "2024-11-15T08:00:00Z",
 *     "updated_at": "2024-12-20T15:00:00Z"
 *   }
 * }
 * 
 * @example Error - Validation failed
 * {
 *   "error": {
 *     "code": "VALIDATION_ERROR",
 *     "message": "Invalid locale",
 *     "details": {
 *       "field": "locale",
 *       "issue": "Must be one of: id, en, nl, ja, de, ko, ar, zh, jv"
 *     }
 *   }
 * }
 */
export type UpdateProfileResponse = 
  | ApiSuccessResponse<Profile>
  | ApiErrorResponse;

/**
 * @example Success - Role updated (admin only)
 * {
 *   "data": {
 *     "id": "123e4567-e89b-12d3-a456-426614174000",
 *     "display_name": "Siti Nurhaliza",
 *     "role": "contributor",
 *     "locale": "id",
 *     "prefs": {},
 *     "followed_regions": [],
 *     "created_at": "2024-12-01T12:00:00Z",
 *     "updated_at": "2024-12-20T16:00:00Z"
 *   }
 * }
 * 
 * @example Error - Forbidden (not admin)
 * {
 *   "error": {
 *     "code": "FORBIDDEN",
 *     "message": "Only admins can change user roles"
 *   }
 * }
 * 
 * @example Error - Cannot demote self
 * {
 *   "error": {
 *     "code": "CONFLICT",
 *     "message": "Cannot change your own role"
 *   }
 * }
 */
export type UpdateProfileRoleResponse = 
  | ApiSuccessResponse<Profile>
  | ApiErrorResponse;

export const ProfileSchema = z.object({
  id: z.string().uuid(),
  display_name: z.string().nullable(),
  role: z.enum(['user', 'contributor', 'moderator', 'admin']),
  locale: z.string(),
  prefs: z.record(z.string(), z.unknown()),
  followed_regions: z.array(z.string()),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
});

export const GetProfilesQuerySchema = z.object({
  role: z.enum(['user', 'contributor', 'moderator', 'admin']).optional(),
  page: z.number().int().min(1).default(1),
  per_page: z.number().int().min(1).max(100).default(20),
});

export const UpdateProfileRequestSchema = z.object({
  display_name: z.string().min(1).max(100).optional(),
  locale: z.enum(['id', 'en', 'nl', 'ja', 'de', 'ko', 'ar', 'zh', 'jv']).optional(),
  prefs: z.record(z.string(), z.unknown()).optional(),
  followed_regions: z.array(z.string()).optional(),
});

export const UpdateProfileRoleRequestSchema = z.object({
  role: z.enum(['user', 'contributor', 'moderator', 'admin']),
  reason: z.string().min(10, 'Reason must be at least 10 characters'),
});