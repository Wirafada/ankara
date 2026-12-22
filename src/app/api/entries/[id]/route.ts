import { NextRequest } from 'next/server';
import { getAuthContextFromRequest } from '@/lib/server/auth';
import { canModerate, type LegacyAuthContext } from '@/lib/server/roles';
import { fetchDraftWithEvidence } from '@/lib/server/moderation';
import { supabaseServer } from '@/lib/server/supabase';

export const runtime = 'nodejs';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const draft = await fetchDraftWithEvidence(id);

    if (!draft) {
      return Response.json(
        {
          error: 'Entry not found',
          code: 'NOT_FOUND',
        },
        { status: 404 }
      );
    }

    if (draft.status === 'pending' || draft.status === 'needs_edit') {
      const auth = await getAuthContextFromRequest(request);
      
      // Convert to LegacyAuthContext for canModerate compatibility
      const legacyAuth: LegacyAuthContext = {
        userId: auth.user?.id || '',
        role: (auth.profile?.role === 'moderator' || auth.profile?.role === 'admin') ? auth.profile.role : 'user',
        user: { id: auth.user?.id || '' },
        profile: { role: (auth.profile?.role === 'moderator' || auth.profile?.role === 'admin') ? auth.profile.role : 'user' },
        db: supabaseServer,
      };
      
      if (!canModerate(legacyAuth)) {
        return Response.json(
          {
            error: 'Access denied',
            code: 'FORBIDDEN',
            hint: 'Only moderators can view pending entries',
          },
          { status: 403 }
        );
      }
    }

    return Response.json({
      success: true,
      data: {
        entry: {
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
        },
        
        agent_run: draft.agent_run || null,
        
        agent_steps: draft.agent_steps || [],
        
        sources: draft.sources || [],
      },
    });
  } catch (error) {
    console.error('[ENTRIES] Error fetching entry:', error);
    
    return Response.json(
      {
        error: 'Failed to fetch entry',
        code: 'INTERNAL_ERROR',
        hint: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
