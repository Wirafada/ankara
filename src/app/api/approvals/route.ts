import { NextRequest } from 'next/server';
import { requireRole } from '@/lib/server/roles';
import { requireFourEyesEntry, requireFourEyesCitizenReport } from '@/lib/server/four-eyes';
import { supabaseServer } from '@/lib/server/supabase';

export const runtime = 'nodejs';

interface ApprovalRequest {
  kind: 'entry' | 'citizen_report';
  target_id: string;
  decision: 'approve' | 'reject' | 'edit';
  reason?: string;
}

export async function POST(request: NextRequest) {

  const auth = await requireRole(request, 'moderator');
  if (auth instanceof Response) return auth;

  try {
    const body: ApprovalRequest = await request.json();

    if (!body.kind || !['entry', 'citizen_report'].includes(body.kind)) {
      return Response.json(
        { error: 'Invalid kind (must be entry or citizen_report)', code: 'INVALID_KIND' },
        { status: 400 }
      );
    }

    if (!body.target_id || typeof body.target_id !== 'string') {
      return Response.json(
        { error: 'Missing or invalid target_id', code: 'INVALID_TARGET_ID' },
        { status: 400 }
      );
    }

    if (!body.decision || !['approve', 'reject', 'edit'].includes(body.decision)) {
      return Response.json(
        { error: 'Invalid decision (must be approve, reject, or edit)', code: 'INVALID_DECISION' },
        { status: 400 }
      );
    }

    if (body.kind === 'entry') {
      const fourEyesError = await requireFourEyesEntry(auth.user!.id, body.target_id);
      if (fourEyesError) return fourEyesError;
    } else if (body.kind === 'citizen_report') {
      const fourEyesError = await requireFourEyesCitizenReport(auth.user!.id, body.target_id);
      if (fourEyesError) return fourEyesError;
    }

    const { data: approval, error: approvalError } = await supabaseServer
      .from('approvals')
      .insert({
        kind: body.kind,
        target_id: body.target_id,
        decided_by: auth.user!.id,
        decision: body.decision,
        reason: body.reason || null,
        decided_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (approvalError) {
      console.error('[APPROVALS] Error creating approval:', approvalError);
      return Response.json(
        { error: 'Failed to create approval', code: 'DATABASE_ERROR' },
        { status: 500 }
      );
    }

    if (body.kind === 'entry') {
      const newStatus =
        body.decision === 'approve' ? 'approved' : body.decision === 'reject' ? 'rejected' : 'needs_edit';

      const { error: updateError } = await supabaseServer
        .from('entries')
        .update({
          status: newStatus,
          approved_by: body.decision === 'approve' ? auth.user!.id : null,
          approved_at: body.decision === 'approve' ? new Date().toISOString() : null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', body.target_id);

      if (updateError) {
        console.error('[APPROVALS] Error updating entry:', updateError);
        return Response.json(
          { error: 'Failed to update entry status', code: 'DATABASE_ERROR' },
          { status: 500 }
        );
      }
    } else if (body.kind === 'citizen_report') {
      const newStatus = body.decision === 'approve' ? 'approved' : 'rejected';

      const { error: updateError } = await supabaseServer
        .from('citizen_reports')
        .update({
          status: newStatus,
          reviewed_by: auth.user!.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', body.target_id);

      if (updateError) {
        console.error('[APPROVALS] Error updating citizen_report:', updateError);
        return Response.json(
          { error: 'Failed to update report status', code: 'DATABASE_ERROR' },
          { status: 500 }
        );
      }
    }

    console.log(
      `[APPROVALS] ✅ ${auth.profile?.display_name} ${body.decision}d ${body.kind} ${body.target_id}`
    );

    return Response.json({
      success: true,
      approval_id: approval.id,
      target_id: body.target_id,
      decision: body.decision,
      decided_by: auth.user!.id,
      decided_at: approval.decided_at,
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
  const auth = await requireRole(request, 'moderator');
  if (auth instanceof Response) return auth;

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || 'pending';
    const kind = searchParams.get('kind') || 'all';
    const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 100);

    let query = supabaseServer
      .from('entries')
      .select('*, run_id, agent_runs!inner(started_by)')
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(limit);

    const { data: entries, error } = await query;

    if (error) {
      console.error('[APPROVALS] Error fetching entries:', error);
      return Response.json(
        { error: 'Failed to fetch approvals', code: 'DATABASE_ERROR' },
        { status: 500 }
      );
    }

    return Response.json({
      approvals: entries?.map(entry => ({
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
