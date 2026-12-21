/**
 * src/lib/server/supabase.ts
 * Server-side Supabase client with service role key (bypasses RLS).
 * Use ONLY in server contexts (API routes, Server Components, cron jobs).
 */

import { createClient } from '@supabase/supabase-js';

if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
  throw new Error('Missing env.NEXT_PUBLIC_SUPABASE_URL');
}

if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error('Missing env.SUPABASE_SERVICE_ROLE_KEY');
}

/**
 * Server-side Supabase client with service role key.
 * Bypasses Row Level Security (RLS) - use with caution!
 */
export const supabaseServer = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  }
);

/**
 * Legacy export for backward compatibility with seed script.
 */
export const getServiceRoleSupabaseClient = () => supabaseServer;
