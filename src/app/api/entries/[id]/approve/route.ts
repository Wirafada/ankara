import { NextRequest } from 'next/server';
import { requireRole } from '@/lib/server/roles';
import { executeApproval, type ApprovalAction } from '@/lib/server/moderation';
import { z } from 'zod';

export const runtime = 'nodejs';

const ApprovalRequestSchema = z.object({
  decision: z.enum(['approve', 'edit_and_approve', 'reject']),
  reason: z.string().optional(),
  diff: z.record(z.string(), z.any()).optional(),
});

type ApprovalRequest = z.infer<typeof ApprovalRequestSchema>;

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(request, 'moderator');
  if (auth instanceof Response) return auth;

  try {
    const { id: entryId } = await params;

    const body = await request.json();
    const validation = ApprovalRequestSchema.safeParse(body);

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

    const { decision, reason, diff } = validation.data;

    if (decision === 'reject' && !reason) {
      return Response.json(
        {
          error: 'Reason is required for rejection',
          code: 'MISSING_REASON',
          hint: 'Provide a clear explanation for why this entry is rejected',
        },
        { status: 400 }
      );
    }

    if (decision === 'edit_and_approve' && !diff) {
      return Response.json(
        {
          error: 'Diff is required for edit_and_approve',
          code: 'MISSING_DIFF',
          hint: 'Provide changes to apply before approval',
        },
        { status: 400 }
      );
    }

    const action: ApprovalAction = {
      entry_id: entryId,
      decision,
      reason,
      diff,
    };

    const result = await executeApproval(action, auth.user!.id);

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

    console.log(
      `[APPROVAL] ✅ Moderator ${auth.profile?.display_name} ${decision}ed entry ${entryId}`
    );

    return Response.json({
      success: true,
      data: {
        entry_id: entryId,
        decision,
        approval_id: result.approval_id,
        decided_by: auth.user!.id,
        decided_at: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('[APPROVAL] Error:', error);
    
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