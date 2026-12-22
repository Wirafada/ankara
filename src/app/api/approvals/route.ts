import { NextRequest } from 'next/server';
import { requireRoleLegacy } from '@/lib/server/roles';
import { executeApproval, type ApprovalAction } from '@/lib/server/moderation';
import { supabaseServer } from '@/lib/server/supabase';
import { z } from 'zod';

export const runtime = 'nodejs';

const LegacyApprovalRequestSchema = z.object({
  kind: z.enum(['entry', 'citizen_report']),
  target_id: z.string().uuid(),
  decision: z.enum(['approve', 'reject', 'edit']),
  reason: z.string().optional(),
  diff: z.record(z.string(), z.any()).optional(),
});

export async function POST(request: NextRequest) {
  const auth = await requireRoleLegacy(request, 'moderator');
  if (auth instanceof Response) return auth;

  try {
    const body = await request.json();
    const validation = LegacyApprovalRequestSchema.safeParse(body);

    if (!validation.success) {
      return Response.json(
        {
          error: 'Invalid request',
          code: 'VALIDATION_ERROR',
          details: validation.error.issues,
        },
        { status: 400 }
      );
    }

    const { kind, target_id, decision, reason, diff } = validation.data;

    if (kind !== 'entry') {
      return Response.json(
        {
          error: 'Only entry kind is supported in this endpoint',
          code: 'UNSUPPORTED_KIND',
          hint: 'Use specific endpoints for other approval kinds',
        },
        { status: 400 }
      );
    }

    const mappedDecision = decision === 'edit' ? 'edit_and_approve' : decision;

    const action: ApprovalAction = {
      entry_id: target_id,
      decision: mappedDecision as 'approve' | 'edit_and_approve' | 'reject',
      reason,
      diff,
    };

    const result = await executeApproval(action, auth.user.id);

    if (!result.success) {
      const statusCode = result.error?.includes('four-eyes') ? 403 : 400;
      return Response.json(
        {
          error: result.error || 'Approval failed',
          code: result.error?.includes('four-eyes')
            ? 'FOUR_EYES_VIOLATION'
            : 'APPROVAL_FAILED',
        },
        { status: statusCode }
      );
    }

    return Response.json({
      success: true,
      approval_id: result.approval_id,
      target_id,
      decision: mappedDecision,
      decided_by: auth.user.id,
      decided_at: new Date().toISOString(),
    });
  } catch (error) {
    console.error('[APPROVALS] Error:', error);
    return Response.json(
      {
        error: 'Internal server error',
        code: 'INTERNAL_ERROR',
        hint: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  const auth = await requireRoleLegacy(request, 'moderator');
  if (auth instanceof Response) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 100);

    const { data: entries, error } = await supabaseServer
      .from('entries')
      .select(`
        *,
        agent_runs!entries_run_id_fkey (
          id,
          task,
          started_by
        )
      `)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('[APPROVALS] Error fetching entries:', error);
      return Response.json(
        { error: 'Failed to fetch approvals', code: 'DATABASE_ERROR' },
        { status: 500 }
      );
    }

    return Response.json({
      approvals:
        entries?.map((entry) => ({
          id: entry.id,
          kind: 'entry',
          target_id: entry.id,
          created_at: entry.created_at,
          target: {
            title: entry.title,
            summary: entry.summary,
            aspect: entry.aspect,
            region_id: entry.region_id,
            credibility: entry.credibility,
            reasoning: entry.reasoning,
          },
        })) || [],
      total: entries?.length || 0,
    });
  } catch (error) {
    console.error('[APPROVALS] Error:', error);

    return Response.json(
      {
        error: 'Internal server error',
        code: 'INTERNAL_ERROR',
        hint: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
