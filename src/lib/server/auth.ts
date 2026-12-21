import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextRequest } from 'next/server';
import type { User, Session } from '@supabase/supabase-js';

export type UserRole = 'tamu' | 'pembaca' | 'editor' | 'moderator' | 'pemeriksa' | 'admin';

export interface UserProfile {
  id: string;
  display_name: string | null;
  role: UserRole;
  locale: string;
  contribution_score: number;
  badges: string[];
}

export interface AuthContext {
  user: User | null;
  profile: UserProfile | null;
  session: Session | null;
  isGuest: boolean;
}

export async function createServerSupabaseClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
        set(name: string, value: string, options) {
          try {
            cookieStore.set({ name, value, ...options });
          } catch {
            // Cookie setting may fail in read-only context
          }
        },
        remove(name: string, options) {
          try {
            cookieStore.set({ name, value: '', ...options });
          } catch {
            // Cookie removal may fail in read-only context
          }
        },
      },
    }
  );
}

export function createRouteSupabaseClient(request: NextRequest) {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value;
        },
        set() {
          // No-op in route handler context
        },
        remove() {
          // No-op in route handler context
        },
      },
    }
  );
}

export async function getAuthContext(): Promise<AuthContext> {
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      user: null,
      profile: null,
      session: null,
      isGuest: true,
    };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, display_name, role, locale, contribution_score, badges')
    .eq('id', user.id)
    .single();

  const {
    data: { session },
  } = await supabase.auth.getSession();

  return {
    user,
    profile: profile || null,
    session,
    isGuest: false,
  };
}

export async function getAuthContextFromRequest(
  request: NextRequest
): Promise<AuthContext> {
  const supabase = createRouteSupabaseClient(request);

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      user: null,
      profile: null,
      session: null,
      isGuest: true,
    };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, display_name, role, locale, contribution_score, badges')
    .eq('id', user.id)
    .single();

  const {
    data: { session },
  } = await supabase.auth.getSession();

  return {
    user,
    profile: profile || null,
    session,
    isGuest: false,
  };
}

export async function requireAuth(
  request: NextRequest
): Promise<AuthContext | Response> {
  const auth = await getAuthContextFromRequest(request);

  if (auth.isGuest || !auth.user) {
    return Response.json(
      { error: 'Authentication required', code: 'AUTH_REQUIRED' },
      { status: 401 }
    );
  }

  return auth;
}