"use client";

import { Heart } from "lucide-react";
import { useLiked, type Entry } from "./history";
import { useMessages } from "./locale";

/** Tombol suka ala platform besar; tercatat di tab "Disukai" pada profil. */
export default function LikeButton({ entry }: { entry: Entry }) {
  const me = useMessages().me;
  const [liked, toggle] = useLiked(entry.ref);
  return <button type="button" aria-pressed={liked} onClick={() => toggle(entry)}
    style={{ display: "inline-flex", alignItems: "center", gap: 6, minHeight: 44, padding: "0 16px", borderRadius: 999,
      border: "1px solid var(--line)", background: liked ? "var(--aksen)" : "var(--surface)", color: liked ? "#1b1e24" : "var(--ink)",
      font: "inherit", fontWeight: 700, cursor: "pointer" }}>
    <Heart size={18} aria-hidden="true" fill={liked ? "currentColor" : "none"}/>{liked ? me.liked : me.like}
  </button>;
}
