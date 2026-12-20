"use client";

import { useEffect, useState } from "react";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** Akun pembaca aktif hanya kalau Supabase sudah dikonfigurasi. Tanpa itu, aplikasi berjalan sebagai tamu. */
export const accountsEnabled = Boolean(url && key);

let client: SupabaseClient | null = null;
export function accounts(): SupabaseClient | null {
  if (!accountsEnabled) return null;
  client ??= createClient(url!, key!, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: "ankara.account" },
  });
  return client;
}

export type AccountState = { ready: boolean; user: User | null };

export function useAccount(): AccountState {
  const [state, set] = useState<AccountState>({ ready: !accountsEnabled, user: null });
  useEffect(() => {
    const sb = accounts();
    if (!sb) return;
    let live = true;
    sb.auth.getSession().then(({ data }) => {
      if (live) set({ ready: true, user: data.session?.user ?? null });
    }).catch(() => live && set({ ready: true, user: null }));
    const { data } = sb.auth.onAuthStateChange((_event, session) => {
      if (live) set({ ready: true, user: session?.user ?? null });
    });
    return () => {
      live = false;
      data.subscription.unsubscribe();
    };
  }, []);
  return state;
}

export function displayName(user: User): string {
  const name = user.user_metadata?.display_name;
  return typeof name === "string" && name.trim() ? name.trim() : (user.email ?? "");
}
