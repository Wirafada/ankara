import { NextRequest } from 'next/server';
import { getAuthContextFromRequest } from '@/lib/server/auth';
import { requireRateLimit, addRateLimitHeaders, checkRateLimit } from '@/lib/server/rate-limit';

export const runtime = 'nodejs';

interface AskRequest {
  question: string;
  region_id?: string;
  aspect?: string;
}

export async function POST(request: NextRequest) {
  const startTime = Date.now();

  const rateLimitError = await requireRateLimit(request);
  if (rateLimitError) return rateLimitError;

  const rateLimitResult = await checkRateLimit(request);

  const auth = await getAuthContextFromRequest(request);

  try {
    const body: AskRequest = await request.json();

    if (!body.question || typeof body.question !== 'string') {
      return Response.json(
        { error: 'Missing or invalid question', code: 'INVALID_REQUEST' },
        { status: 400 }
      );
    }

    if (body.question.length < 3 || body.question.length > 500) {
      return Response.json(
        {
          error: 'Question must be between 3 and 500 characters',
          code: 'INVALID_QUESTION_LENGTH',
        },
        { status: 400 }
      );
    }

    const mockResponse = {
      answer: `Ini adalah jawaban mock untuk pertanyaan: "${body.question}". RAG pipeline belum diimplementasi. Fitur ini akan mengembalikan jawaban berdasarkan data indeks ANKARA yang kredibel (label A/B) dan sudah disetujui moderator.`,
      sources: [
        {
          entry_id: 'mock-entry-1',
          title: 'Mock Entry Title',
          credibility: 'A',
          event_time: new Date().toISOString(),
        },
      ],
      metadata: {
        region: body.region_id || 'all',
        aspect: body.aspect || 'all',
        data_points: 1,
        query_time_ms: Date.now() - startTime,
        user_role: auth.profile?.role || 'tamu',
      },
    };

    const response = Response.json(mockResponse);
    return addRateLimitHeaders(response, rateLimitResult);
  } catch (error) {
    console.error('[TANYA_ANKARA] Error:', error);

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
