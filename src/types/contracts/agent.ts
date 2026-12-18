import { z } from 'zod';
import type { ApiSuccessResponse, ApiErrorResponse } from './responses';

export interface AgentRun {
  id: string;
  trigger: 'manual' | 'cron';
  task: string;
  region_id: string | null;
  aspects: string[] | null;
  plan: Record<string, unknown> | null;
  status: 'planning' | 'running' | 'waiting_approval' | 'done' | 'failed';
  step_count: number;
  tokens_in: number;
  tokens_out: number;
  error: string | null;
  started_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface AgentStep {
  id: string;
  run_id: string;
  idx: number;
  kind: 'plan' | 'tool_call' | 'tool_result' | 'summary';
  tool: string | null;
  args: Record<string, unknown> | null;
  result: Record<string, unknown> | null;
  duration_ms: number | null;
  created_at: string;
}

export interface AgentRunWithSteps extends AgentRun {
  steps: AgentStep[];
}

export const AgentRunStatusSchema = z.enum([
  'planning',
  'running',
  'waiting_approval',
  'done',
  'failed',
]);

export const AgentStepKindSchema = z.enum([
  'plan',
  'tool_call',
  'tool_result',
  'summary',
]);

export const AgentRunSchema = z.object({
  id: z.string().uuid(),
  trigger: z.enum(['manual', 'cron']),
  task: z.string(),
  region_id: z.string().nullable(),
  aspects: z.array(z.string()).nullable(),
  plan: z.record(z.string(), z.unknown()).nullable(),
  status: AgentRunStatusSchema,
  step_count: z.number().int().min(0),
  tokens_in: z.number().int().min(0),
  tokens_out: z.number().int().min(0),
  error: z.string().nullable(),
  started_by: z.string().uuid().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const AgentStepSchema = z.object({
  id: z.string().uuid(),
  run_id: z.string().uuid(),
  idx: z.number().int().min(0),
  kind: AgentStepKindSchema,
  tool: z.string().nullable(),
  args: z.record(z.string(), z.unknown()).nullable(),
  result: z.record(z.string(), z.unknown()).nullable(),
  duration_ms: z.number().int().nullable(),
  created_at: z.string(),
});

export interface GetAgentRunsQuery {
  status?: 'planning' | 'running' | 'waiting_approval' | 'done' | 'failed';
  region_id?: string;
  started_by?: string;
  limit?: number;
}

export const GetAgentRunsQuerySchema = z.object({
  status: AgentRunStatusSchema.optional(),
  region_id: z.string().optional(),
  started_by: z.string().uuid().optional(),
  limit: z.number().int().min(1).max(100).optional(),
});

/**
 * Response untuk GET /api/agent/runs
 * @example
 * {
 *   "data": [
 *     {
 *       "id": "123e4567-e89b-12d3-a456-426614174000",
 *       "trigger": "manual",
 *       "task": "Pantau kualitas udara Jakarta 7 hari terakhir",
 *       "region_id": "dki-jakarta",
 *       "aspects": ["udara"],
 *       "plan": {
 *         "steps": [
 *           "Fetch data ISPU",
 *           "Cross-check dengan media",
 *           "Draft entry"
 *         ]
 *       },
 *       "status": "done",
 *       "step_count": 5,
 *       "tokens_in": 1200,
 *       "tokens_out": 800,
 *       "error": null,
 *       "started_by": "user-uuid",
 *       "created_at": "2026-12-17T10:00:00Z",
 *       "updated_at": "2026-12-17T10:05:00Z"
 *     }
 *   ]
 * }
 */
export type GetAgentRunsResponse = ApiSuccessResponse<AgentRun[]>;

/**
 * GET /api/agent/runs/[id]
 * Response untuk single agent run dengan steps
 * @example
 * {
 *   "data": {
 *     "id": "123e4567-e89b-12d3-a456-426614174000",
 *     "trigger": "manual",
 *     "task": "Pantau kualitas udara Jakarta 7 hari terakhir",
 *     "status": "done",
 *     "steps": [
 *       {
 *         "id": "step-1",
 *         "run_id": "123e4567-e89b-12d3-a456-426614174000",
 *         "idx": 0,
 *         "kind": "plan",
 *         "tool": null,
 *         "args": null,
 *         "result": {
 *           "plan": ["Fetch ISPU", "Cross-check", "Draft entry"]
 *         },
 *         "duration_ms": 500,
 *         "created_at": "2026-12-17T10:00:00Z"
 *       },
 *       {
 *         "id": "step-2",
 *         "run_id": "123e4567-e89b-12d3-a456-426614174000",
 *         "idx": 1,
 *         "kind": "tool_call",
 *         "tool": "get_air_quality",
 *         "args": {
 *           "region_id": "dki-jakarta",
 *           "days": 7
 *         },
 *         "result": {
 *           "pm25_avg": 75.2,
 *           "aqi": 150
 *         },
 *         "duration_ms": 2000,
 *         "created_at": "2026-12-17T10:00:01Z"
 *       }
 *     ],
 *     "created_at": "2026-12-17T10:00:00Z",
 *     "updated_at": "2026-12-17T10:05:00Z"
 *   }
 * }
 */
export type GetAgentRunByIdResponse = ApiSuccessResponse<AgentRunWithSteps>;

export interface TriggerAgentCurateRequest {
  task: string;
  region_id?: string;
  aspects?: ('udara' | 'hutan_gambut' | 'air_laut' | 'satwa' | 'sosial' | 'ekonomi')[];
}

export const TriggerAgentCurateRequestSchema = z.object({
  task: z.string().min(10).max(500),
  region_id: z.string().optional(),
  aspects: z.array(
    z.enum(['udara', 'hutan_gambut', 'air_laut', 'satwa', 'sosial', 'ekonomi'])
  ).optional(),
});

/**
 * Response untuk POST /api/agent/curate
 * @example
 * {
 *   "data": {
 *     "run_id": "123e4567-e89b-12d3-a456-426614174000",
 *     "status": "planning",
 *     "created_at": "2026-12-17T12:00:00Z"
 *   }
 * }
 */
export type TriggerAgentCurateResponse = ApiSuccessResponse<{
  run_id: string;
  status: 'planning' | 'running';
  created_at: string;
}>;

/**
 * Error response contoh
 * @example
 * {
 *   "error": {
 *     "code": "VALIDATION_ERROR",
 *     "message": "Task description terlalu pendek (minimal 10 karakter)",
 *     "details": {
 *       "field": "task",
 *       "value": "Test"
 *     }
 *   }
 * }
 */
export type TriggerAgentErrorResponse = ApiErrorResponse;
