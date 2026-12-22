import { NextRequest } from 'next/server';
import { getAuthContextFromRequest } from '@/lib/server/auth';
import { canModerate, type LegacyAuthContext } from '@/lib/server/roles';
import { supabaseServer } from '@/lib/server/supabase';

export const runtime = 'nodejs';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: runId } = await params;

  const auth = await getAuthContextFromRequest(request);
  if (auth.isGuest || !auth.user) {
    return Response.json(
      { error: 'Authentication required', code: 'AUTH_REQUIRED' },
      { status: 401 }
    );
  }

  // Convert to LegacyAuthContext for canModerate compatibility
  const legacyAuth: LegacyAuthContext = {
    userId: auth.user.id,
    role: (auth.profile?.role === 'moderator' || auth.profile?.role === 'admin') ? auth.profile.role : 'user',
    user: { id: auth.user.id },
    profile: { role: (auth.profile?.role === 'moderator' || auth.profile?.role === 'admin') ? auth.profile.role : 'user' },
    db: supabaseServer,
  };

  try {
    const { data: run, error: runError } = await supabaseServer
      .from('agent_runs')
      .select('*')
      .eq('id', runId)
      .single();

    if (runError || !run) {
      return Response.json(
        { error: 'Run not found', code: 'RUN_NOT_FOUND' },
        { status: 404 }
      );
    }

    const isCreator = run.started_by === auth.user.id;
    const isModerator = canModerate(legacyAuth);

    if (!isCreator && !isModerator) {
      return Response.json(
        { error: 'Access denied', code: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const { data: steps } = await supabaseServer
      .from('agent_steps')
      .select('*')
      .eq('run_id', runId)
      .order('idx', { ascending: true });

    let draftEntry = null;
    if (run.status !== 'failed') {
      const { data } = await supabaseServer
        .from('entries')
        .select('*')
        .eq('run_id', runId)
        .single();

      draftEntry = data;
    }

    return Response.json({
      run: {
        id: run.id,
        trigger: run.trigger,
        task: run.task,
        region_id: run.region_id,
        aspects: run.aspects,
        plan: run.plan,
        status: run.status,
        step_count: run.step_count,
        tokens_in: run.tokens_in,
        tokens_out: run.tokens_out,
        error: run.error,
        started_by: run.started_by,
        created_at: run.created_at,
        updated_at: run.updated_at,
      },
      steps: steps || [],
      draft_entry: draftEntry,
    });
  } catch (error) {
    console.error('[GET RUN] Error:', error);

    return Response.json(
      {
        error: 'Internal server error',
        code: 'INTERNAL_ERROR',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}