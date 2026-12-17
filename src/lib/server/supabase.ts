import { createClient } from '@supabase/supabase-js';

export function getServerSupabaseClient() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!url) {
        throw new Error(
            'Missing NEXT_PUBLIC_SUPABASE_URL environment variable. ' +
            'Add it to .env.local from Supabase Dashboard → Settings → API'
        );
    }

    if (!anonKey) {
        throw new Error(
            'Missing NEXT_PUBLIC_SUPABASE_ANON_KEY environment variable. ' +
            'Add it to .env.local from Supabase Dashboard → Settings → API'
        );
    }

    return createClient(url, anonKey, {
        auth: { persistSession: false },
    });
}

export function getServiceRoleSupabaseClient() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url) {
        throw new Error(
            'Missing NEXT_PUBLIC_SUPABASE_URL environment variable. ' +
            'Add it to .env.local from Supabase Dashboard → Settings → API'
        );
    }

    if (!serviceKey) {
        throw new Error(
            'Missing SUPABASE_SERVICE_ROLE_KEY environment variable. ' +
            'Add it to .env.local from Supabase Dashboard → Settings → API → service_role. ' +
            'JANGAN commit key ini ke git!'
        );
    }

    return createClient(url, serviceKey, {
        auth: {
            persistSession: false,
            autoRefreshToken: false,
        },
    });
}