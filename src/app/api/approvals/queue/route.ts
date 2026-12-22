import { NextRequest } from 'next/server';
import { requireRoleLegacy } from '@/lib/server/roles';
import { fetchModerationQueue } from '@/lib/server/moderation';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const auth = await requireRoleLegacy(request, 'moderator');
  if (auth instanceof Response) return auth;

  try {
    const { searchParams } = new URL(request.url);
    
    const limit = Math.min(
      parseInt(searchParams.get('limit') || '20', 10),
      100
    );
    const offset = Math.max(
      parseInt(searchParams.get('offset') || '0', 10),
      0
    );
    const aspect = searchParams.get('aspect') || undefined;
    const region_id = searchParams.get('region_id') || undefined;

    const { drafts, total } = await fetchModerationQueue({
      limit,
      offset,
      aspect,
      region_id,
    });

    return Response.json({
      success: true,
      data: {
        drafts: drafts.map((draft) => ({
          id: draft.id,
          title: draft.title,
          summary: draft.summary,
          aspect: draft.aspect,
          region_id: draft.region_id,
          event_time: draft.event_time,
          severity: draft.severity,
          credibility: draft.credibility,
          confidence: draft.confidence,
          reasoning: draft.reasoning,
          status: draft.status,
          is_sensitive: draft.is_sensitive,
          created_at: draft.created_at,
          updated_at: draft.updated_at,
          
          agent_run: draft.agent_run ? {
            id: draft.agent_run.id,
            task: draft.agent_run.task,
            status: draft.agent_run.status,
            step_count: draft.agent_run.step_count,
            started_by: draft.agent_run.started_by,
            created_at: draft.agent_run.created_at,
          } : null,
        })),
        pagination: {
          limit,
          offset,
          total,
          has_more: offset + limit < total,
        },
      },
    });
  } catch (error) {
    console.error('[QUEUE] Error fetching moderation queue:', error);
    
    return Response.json(
      {
        success: false,
        error: 'Failed to fetch moderation queue',
        code: 'INTERNAL_ERROR',
        hint: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}