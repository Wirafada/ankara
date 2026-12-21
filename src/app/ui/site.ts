"use client";
/** Isi kaki halaman dari Supabase (public.site_content), dengan isi bawaan bila belum ada / tidak tersambung. */
import { useEffect, useState } from "react";
import { accounts } from "./account";
import { SITE_DEFAULT, type SiteItem } from "../atlas/more2";

export function useSite() {
  const [items, set] = useState<SiteItem[]>(SITE_DEFAULT);
  const [live, setLive] = useState(false);
  useEffect(() => {
    const sb = accounts(); if (!sb) return;
    let off = false;
    void sb.from("site_content").select("id,kind,title,subtitle,url,icon,sort,visible").order("sort").then(({ data, error }) => {
      if (off || error || !data?.length) return;
      const kinds = new Set(data.map(d => d.kind));
      // Jenis yang belum diisi admin tetap memakai isi bawaan.
      set([...(data as SiteItem[]), ...SITE_DEFAULT.filter(d => !kinds.has(d.kind))]);
      setLive(true);
    });
    return () => { off = true; };
  }, []);
  return { items, live };
}
