import {createGoogleGenerativeAI} from "@ai-sdk/google";

/**
 * Rantai model Gemini: model utama dari ANKARA_GEMINI_MODEL, lalu cadangan.
 * Cadangan bisa diatur lewat ANKARA_GEMINI_FALLBACK_MODELS (dipisah koma).
 * Bawaan memakai model stabil, karena model terbaru paling sering penuh (503).
 */
export const DEFAULT_FALLBACK_MODELS = ["gemini-3.7-flash", "gemini-3.5-flash-lite"];

export function geminiModels(): string[] {
  const extra = process.env.ANKARA_GEMINI_FALLBACK_MODELS;
  const list = [process.env.ANKARA_GEMINI_MODEL, ...(extra ? extra.split(",") : DEFAULT_FALLBACK_MODELS)]
    .map(x => x?.trim()).filter((x): x is string => Boolean(x));
  return [...new Set(list)].slice(0, 3);
}

/** Usaha berpikir rendah untuk jawaban singkat dan pemanggilan alat (bawaan gemini-3.8-flash: medium, sering melewati batas waktu). */
export const QUICK = { google: { thinkingConfig: { thinkingLevel: "low" as const } } };

type Model = ReturnType<ReturnType<typeof createGoogleGenerativeAI>>;

/**
 * Jalankan `attempt` dengan model pertama; bila error atau mengembalikan null, coba model berikutnya.
 * Semua percobaan berbagi satu batas waktu `ms`; model yang masih punya cadangan paling lama memakai 60% sisa waktu,
 * supaya model yang menggantung tidak menghabiskan jatah cadangannya. Setiap kegagalan dicatat tanpa kunci API.
 */
export async function withGemini<T>(label: string, ms: number,
  attempt: (model: Model, name: string, signal: AbortSignal) => Promise<T | null>, outer?: AbortSignal): Promise<T | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  const models = geminiModels();
  if (!apiKey || !models.length) return null;
  const google = createGoogleGenerativeAI({ apiKey });
  const deadline = Date.now() + ms;
  for (const [i, name] of models.entries()) {
    const left = deadline - Date.now();
    if (left < 1500 || outer?.aborted) break;
    const slot = i < models.length - 1 ? Math.max(1500, Math.floor(left * 0.6)) : left;
    const signal = outer ? AbortSignal.any([outer, AbortSignal.timeout(slot)]) : AbortSignal.timeout(slot);
    try {
      const result = await attempt(google(name), name, signal);
      if (result !== null) {
        if (i > 0) console.warn(`[${label}] berhasil dengan model cadangan`, { model: name });
        return result;
      }
      console.warn(`[${label}] model tidak memberi hasil yang dipakai`, { model: name });
    } catch (e) {
      const err = e as { name?: string; statusCode?: number; message?: string };
      console.error(`[${label}] gemini gagal`, { model: name, name: err?.name, status: err?.statusCode,
        message: String(err?.message ?? "").replace(apiKey, "***").slice(0, 300) });
    }
  }
  return null;
}
