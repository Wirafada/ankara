import { NextRequest } from 'next/server';
import { requireRoleLegacy } from '@/lib/server/roles';
import { curate, type CurateInput } from '@/lib/server/curator';
import { z } from 'zod';

export const runtime = 'nodejs';
export const maxDuration = 300;

const CurateRequestSchema = z.object({
  claim: z.string().min(10).max(500),
  region_id: z.string().min(1),
  aspect: z.enum(['udara', 'hutan_gambut', 'air_laut', 'satwa', 'sosial', 'ekonomi']),
});

const curatorRateLimits = new Map<string, { count: number; resetAt: number }>();

function checkCuratorRateLimit(userId: string): { allowed: boolean; resetAt?: number } {
  const now = Date.now();
  const userLimit = curatorRateLimits.get(userId);

  if (userLimit && userLimit.resetAt < now) {
    curatorRateLimits.delete(userId);
  }

  if (!userLimit || userLimit.resetAt < now) {
    curatorRateLimits.set(userId, {
      count: 1,
      resetAt: now + 3600000, 
    });
    return { allowed: true };
  }

  if (userLimit.count >= 5) {
    return { allowed: false, resetAt: userLimit.resetAt };
  }

  userLimit.count++;
  return { allowed: true };
}

export async function POST(request: NextRequest) {
  const auth = await requireRoleLegacy(request, 'editor');
  if (auth instanceof Response) return auth;

  const rateLimit = checkCuratorRateLimit(auth.user.id);
  if (!rateLimit.allowed) {
    return Response.json(
      {
        error: 'Rate limit exceeded',
        code: 'CURATOR_RATE_LIMIT',
        limit: 5,
        window: '1 hour',
        resetAt: new Date(rateLimit.resetAt!).toISOString(),
        hint: 'You can run up to 5 curator tasks per hour. Please wait.',
      },
      {
        status: 429,
        headers: {
          'Retry-After': Math.ceil((rateLimit.resetAt! - Date.now()) / 1000).toString(),
        },
      }
    );
  }

  try {
    const body = await request.json();
    const validation = CurateRequestSchema.safeParse(body);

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

    const { claim, region_id, aspect } = validation.data;

    const input: CurateInput = {
      claim,
      region_id,
      aspect,
      user_id: auth.user.id,
    };

    console.log(`[CURATOR API] Starting run for user ${auth.user.id}: ${claim.slice(0, 50)}...`);

    const result = await curate(input);

    console.log(`[CURATOR API] Run ${result.run_id} completed: ${result.status} (${result.mode} mode)`);

    return Response.json({
      success: true,
      run_id: result.run_id,
      status: result.status,
      mode: result.mode,
      steps_count: result.steps_count,
      draft_entry_id: result.draft_entry_id,
      message:
        result.status === 'waiting_approval'
          ? 'Draft created successfully. Waiting for moderator approval.'
          : 'Run completed.',
    });
  } catch (error) {
    console.error('[CURATOR API] Error:', error);

    return Response.json(
      {
        error: 'Internal server error',
        code: 'CURATOR_ERROR',
        message: error instanceof Error ? error.message : 'Unknown error',
        hint: 'The curator agent encountered an error. Please try again or contact support.',
      },
      { status: 500 }
    );
  }
}