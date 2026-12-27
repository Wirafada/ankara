"use client";
/** "Kenapa label ini?": alasan label kredibilitas A–D untuk pengunjung.
 *  Menampilkan aturan label, dasar penilaian kabar itu, alasan kurator (bila ada),
 *  pengaruhnya pada indeks, dan tautan ke halaman Transparansi. */
import Link from "next/link";
import { useT } from "../ui/locale";
import { GRADE_COLOR, GRADE_LABEL, type Grade } from "./data";
import s from "./label-why.module.css";

/** Bagian meta sebelum " · " pertama, mis. "ISPU KLHK + media nasional · 8 jam lalu" → "ISPU KLHK + media nasional". */
export const basisOf = (meta?: string) => meta?.split(" · ")[0]?.trim() || undefined;

export default function LabelWhy({ grade, basis, reason, open, flush }: {
  grade: Grade; basis?: string; reason?: string; open?: boolean; flush?: boolean;
}) {
  const t = useT("atlas");
  return <details className={s.why} open={open} data-flush={flush || undefined}>
    <summary>{t("why.ask", { grade })}</summary>
    <div className={s.body}>
      <p><span className={s.chip} style={{ background: GRADE_COLOR[grade] }}>{grade}</span> <b>{GRADE_LABEL[grade]}.</b> {t(`why.rule.${grade}`)}</p>
      {basis && <p><b>{t("why.basis")}:</b> {basis}</p>}
      {reason && <p>{reason}</p>}
      <p className={s.effect}>{t(`why.effect.${grade}`)}</p>
      <Link prefetch={false} href="/transparansi">{t("why.how")} →</Link>
    </div>
  </details>;
}
