import { NextRequest, NextResponse } from 'next/server';

export function verifyCronAuth(request: NextRequest): NextResponse | null {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret) {
    console.error('[CRON_AUTH] ❌ CRON_SECRET not configured');
    return NextResponse.json(
      {
        error: 'Server configuration error',
        code: 'CRON_SECRET_MISSING',
        hint: 'CRON_SECRET environment variable must be set (use "dev-test-secret" for local dev)',
      },
      { status: 500 }
    );
  }

  if (!authHeader) {
    console.warn('[CRON_AUTH] ❌ Missing Authorization header');
    return NextResponse.json(
      {
        error: 'Unauthorized',
        code: 'AUTH_HEADER_MISSING',
        hint: 'Include Authorization: Bearer {CRON_SECRET} header',
      },
      { status: 401 }
    );
  }

  const expectedAuth = `Bearer ${cronSecret}`;
  if (authHeader !== expectedAuth) {
    console.warn('[CRON_AUTH] ❌ Invalid CRON_SECRET');
    return NextResponse.json(
      {
        error: 'Unauthorized',
        code: 'INVALID_CRON_SECRET',
        hint: 'Authorization header does not match expected secret',
      },
      { status: 401 }
    );
  }

  console.log('[CRON_AUTH] ✅ Authorized');
  return null;
}