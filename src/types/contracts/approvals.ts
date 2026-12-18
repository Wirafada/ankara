import { z } from 'zod';
import type { ApiSuccessResponse, ApiErrorResponse, ApiEmptyResponse } from './responses';

export interface Approval {
  id: string;
  kind: 'entry' | 'report' | 'ledger' | 'weight' | 'citizen_report';
  target_id: string;
  requested_by_run: string | null;
  decided_by: string | null;
  decision: 'approve' | 'reject' | 'edit' | null;
  reason: string | null;
  diff: Record<string, unknown> | null;
  decided_at: string | null;
  created_at: string;
}

export interface ApprovalWithTarget extends Approval {
  target_summary: string;
  target_title?: string;
  requester_name?: string;
}

export interface PendingApprovalItem {
  id: string;
  kind: 'entry' | 'report' | 'ledger' | 'weight' | 'citizen_report';
  target_id: string;
  target_summary: string;
  created_at: string;
  requested_by_run: string | null;
  diff: Record<string, unknown> | null;
}

export interface GetApprovalsQuery {
  kind?: 'entry' | 'report' | 'ledger' | 'weight' | 'citizen_report';
  status?: 'pending' | 'decided';
  decided_by?: string;
  page?: number;
  per_page?: number;
}

export interface GetApprovalsByRunQuery {
  run_id: string;
  page?: number;
  per_page?: number;
}

export interface CreateApprovalRequest {
  kind: 'entry' | 'report' | 'ledger' | 'weight' | 'citizen_report';
  target_id: string;
  requested_by_run?: string;
  diff?: Record<string, unknown>;
}

export interface DecideApprovalRequest {
  decision: 'approve' | 'reject' | 'edit';
  reason?: string;
}

/**
 * @example Success - List of pending approvals
 * {
 *   "data": [
 *     {
 *       "id": "123e4567-e89b-12d3-a456-426614174000",
 *       "kind": "entry",
 *       "target_id": "987fcdeb-51a2-43f7-8c6d-9e8b7a6f5432",
 *       "target_summary": "Kebakaran hutan di Riau mencapai 150 ha",
 *       "created_at": "2024-12-20T10:30:00Z",
 *       "requested_by_run": "456e7890-a12b-34c5-d678-9e0f1a2b3c4d",
 *       "diff": {
 *         "credibility": "B",
 *         "severity": 4
 *       }
 *     }
 *   ],
 *   "meta": {
 *     "page": 1,
 *     "per_page": 20,
 *     "total": 5
 *   }
 * }
 * 
 * @example Empty - No pending approvals
 * { "data": [] }
 * 
 * @example Error - Unauthorized
 * {
 *   "error": {
 *     "code": "FORBIDDEN",
 *     "message": "Only moderators and admins can access approvals"
 *   }
 * }
 */
export type GetApprovalsResponse = 
  | ApiSuccessResponse<PendingApprovalItem[]>
  | ApiEmptyResponse
  | ApiErrorResponse;

/**
 * @example Success - Single approval detail
 * {
 *   "data": {
 *     "id": "123e4567-e89b-12d3-a456-426614174000",
 *     "kind": "entry",
 *     "target_id": "987fcdeb-51a2-43f7-8c6d-9e8b7a6f5432",
 *     "target_summary": "Kebakaran hutan di Riau mencapai 150 ha",
 *     "target_title": "150 Hektar Lahan di Riau Terbakar",
 *     "requested_by_run": "456e7890-a12b-34c5-d678-9e0f1a2b3c4d",
 *     "requester_name": "Agent Curate",
 *     "decided_by": null,
 *     "decision": null,
 *     "reason": null,
 *     "diff": {
 *       "credibility": "B",
 *       "severity": 4
 *     },
 *     "decided_at": null,
 *     "created_at": "2024-12-20T10:30:00Z"
 *   }
 * }
 * 
 * @example Error - Not found
 * {
 *   "error": {
 *     "code": "NOT_FOUND",
 *     "message": "Approval not found"
 *   }
 * }
 */
export type GetApprovalByIdResponse = 
  | ApiSuccessResponse<ApprovalWithTarget>
  | ApiErrorResponse;

/**
 * @example Success - Approval created
 * {
 *   "data": {
 *     "id": "123e4567-e89b-12d3-a456-426614174000",
 *     "kind": "entry",
 *     "target_id": "987fcdeb-51a2-43f7-8c6d-9e8b7a6f5432",
 *     "requested_by_run": "456e7890-a12b-34c5-d678-9e0f1a2b3c4d",
 *     "decided_by": null,
 *     "decision": null,
 *     "reason": null,
 *     "diff": null,
 *     "decided_at": null,
 *     "created_at": "2024-12-20T10:30:00Z"
 *   }
 * }
 * 
 * @example Error - Validation failed
 * {
 *   "error": {
 *     "code": "VALIDATION_ERROR",
 *     "message": "Invalid approval kind",
 *     "details": {
 *       "field": "kind",
 *       "issue": "Must be one of: entry, report, ledger, weight, citizen_report"
 *     }
 *   }
 * }
 */
export type CreateApprovalResponse = 
  | ApiSuccessResponse<Approval>
  | ApiErrorResponse;

/**
 * @example Success - Approval approved
 * {
 *   "data": {
 *     "id": "123e4567-e89b-12d3-a456-426614174000",
 *     "kind": "entry",
 *     "target_id": "987fcdeb-51a2-43f7-8c6d-9e8b7a6f5432",
 *     "requested_by_run": "456e7890-a12b-34c5-d678-9e0f1a2b3c4d",
 *     "decided_by": "789abcde-f012-3456-7890-abcdef123456",
 *     "decision": "approve",
 *     "reason": "Sumber kredibel dan data verifiable",
 *     "diff": null,
 *     "decided_at": "2024-12-20T11:00:00Z",
 *     "created_at": "2024-12-20T10:30:00Z"
 *   }
 * }
 * 
 * @example Success - Approval rejected
 * {
 *   "data": {
 *     "id": "123e4567-e89b-12d3-a456-426614174000",
 *     "kind": "entry",
 *     "target_id": "987fcdeb-51a2-43f7-8c6d-9e8b7a6f5432",
 *     "decided_by": "789abcde-f012-3456-7890-abcdef123456",
 *     "decision": "reject",
 *     "reason": "Sumber tidak kredibel, perlu cross-check lebih lanjut",
 *     "decided_at": "2024-12-20T11:00:00Z",
 *     "created_at": "2024-12-20T10:30:00Z"
 *   }
 * }
 * 
 * @example Error - Already decided
 * {
 *   "error": {
 *     "code": "CONFLICT",
 *     "message": "Approval already decided",
 *     "details": {
 *       "decided_by": "789abcde-f012-3456-7890-abcdef123456",
 *       "decided_at": "2024-12-20T11:00:00Z",
 *       "decision": "approve"
 *     }
 *   }
 * }
 */
export type DecideApprovalResponse = 
  | ApiSuccessResponse<Approval>
  | ApiErrorResponse;

export const ApprovalSchema = z.object({
  id: z.string().uuid(),
  kind: z.enum(['entry', 'report', 'ledger', 'weight', 'citizen_report']),
  target_id: z.string().uuid(),
  requested_by_run: z.string().uuid().nullable(),
  decided_by: z.string().uuid().nullable(),
  decision: z.enum(['approve', 'reject', 'edit']).nullable(),
  reason: z.string().nullable(),
  diff: z.record(z.string(), z.unknown()).nullable(),
  decided_at: z.string().datetime().nullable(),
  created_at: z.string().datetime(),
});

export const GetApprovalsQuerySchema = z.object({
  kind: z.enum(['entry', 'report', 'ledger', 'weight', 'citizen_report']).optional(),
  status: z.enum(['pending', 'decided']).optional(),
  decided_by: z.string().uuid().optional(),
  page: z.number().int().min(1).default(1),
  per_page: z.number().int().min(1).max(100).default(20),
});

export const CreateApprovalRequestSchema = z.object({
  kind: z.enum(['entry', 'report', 'ledger', 'weight', 'citizen_report']),
  target_id: z.string().uuid(),
  requested_by_run: z.string().uuid().optional(),
  diff: z.record(z.string(), z.unknown()).optional(),
});

export const DecideApprovalRequestSchema = z.object({
  decision: z.enum(['approve', 'reject', 'edit']),
  reason: z.string().optional(),
});