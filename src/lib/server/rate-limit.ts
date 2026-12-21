import { NextRequest } from 'next/server';
import { getAuthContextFromRequest } from './auth';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const rateLimitStore = new Map<string, RateLimitEntry>();

setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of rateLimitStore.entries()) {
    if (entry.resetAt < now) {
      rateLimitStore.delete(key);
    }
  }
}, 5 * 60 * 1000);

function getClientIdentifier(request: NextRequest, userId: string | null): string {
  if (userId) {
    return `user:${userId}`;
  }

  const forwarded = request.headers.get('x-forwarded-for');
  const real = request.headers.get('x-real-ip');
  const cfConnecting = request.headers.get('cf-connecting-ip');

  const ip = cfConnecting || real || forwarded?.split(',')[0] || 'unknown';
  return `ip:${ip}`;
}

const RATE_LIMITS = {
  tamu: {
    max: parseInt(process.env.RATE_LIMIT_GUEST || '10', 10),
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '3600000', 10),
  },
  pembaca: {
    max: parseInt(process.env.RATE_LIMIT_USER || '30', 10),
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '3600000', 10),
  },
  editor: {
    max: 60,
    windowMs: 3600000, 
  },
  moderator: {
    max: 100,
    windowMs: 3600000,
  },
  pemeriksa: {
    max: 100,
    windowMs: 3600000, 
  },
  admin: {
    max: 1000,
    windowMs: 3600000,
  },
};

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
}

export async function checkRateLimit(request: NextRequest): Promise<RateLimitResult> {
  const auth = await getAuthContextFromRequest(request);
  const userRole = auth.profile?.role || 'tamu';
  const userId = auth.user?.id || null;

  const clientId = getClientIdentifier(request, userId);
  const config = RATE_LIMITS[userRole];

  const now = Date.now();
  const entry = rateLimitStore.get(clientId);

  if (!entry || entry.resetAt < now) {
    rateLimitStore.set(clientId, {
      count: 1,
      resetAt: now + config.windowMs,
    });

    return {
      allowed: true,
      limit: config.max,
      remaining: config.max - 1,
      resetAt: now + config.windowMs,
    };
  }

  entry.count++;

  if (entry.count > config.max) {
    return {
      allowed: false,
      limit: config.max,
      remaining: 0,
      resetAt: entry.resetAt,
    };
  }

  return {
    allowed: true,
    limit: config.max,
    remaining: config.max - entry.count,
    resetAt: entry.resetAt,
  };
}

export async function requireRateLimit(request: NextRequest): Promise<Response | null> {
  const result = await checkRateLimit(request);

  if (!result.allowed) {
    return Response.json(
      {
        error: 'Rate limit exceeded',
        code: 'RATE_LIMIT_EXCEEDED',
        limit: result.limit,
        resetAt: new Date(result.resetAt).toISOString(),
        hint: 'Please try again later or sign up for higher limits',
      },
      {
        status: 429,
        headers: {
          'X-RateLimit-Limit': result.limit.toString(),
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': result.resetAt.toString(),
          'Retry-After': Math.ceil((result.resetAt - Date.now()) / 1000).toString(),
        },
      }
    );
  }

  return null;
}

export function addRateLimitHeaders(
  response: Response,
  rateLimit: RateLimitResult
): Response {
  response.headers.set('X-RateLimit-Limit', rateLimit.limit.toString());
  response.headers.set('X-RateLimit-Remaining', rateLimit.remaining.toString());
  response.headers.set('X-RateLimit-Reset', rateLimit.resetAt.toString());
  return response;
}