import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const COOKIE = "ankara_portal";
const MAX_AGE = 60 * 60 * 12; // 12 jam

function secret() {
  const s = process.env.PORTAL_SESSION_SECRET ?? process.env.PORTAL_ACCESS_KEY;
  return s && s.length >= 16 ? s : null;
}
const sign = (value: string, key: string) => createHmac("sha256", key).update(value).digest("base64url");

function same(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export const configured = () => Boolean(process.env.PORTAL_ACCESS_KEY && process.env.PORTAL_ACCESS_KEY.length >= 16 && secret());

export function checkKey(input: string) {
  const key = process.env.PORTAL_ACCESS_KEY;
  if (!key || key.length < 16) return false;
  // Bandingkan hash supaya panjang input tidak bocor lewat waktu.
  const h = (v: string) => createHmac("sha256", "ankara-portal").update(v).digest("hex");
  return same(h(input), h(key));
}

export function issue(): { value: string; maxAge: number } {
  const key = secret()!;
  const expires = Math.floor(Date.now() / 1000) + MAX_AGE;
  const body = `v1.${expires}`;
  return { value: `${body}.${sign(body, key)}`, maxAge: MAX_AGE };
}

export function valid(token: string | undefined) {
  const key = secret();
  if (!key || !token) return false;
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "v1") return false;
  const body = `${parts[0]}.${parts[1]}`;
  if (!same(parts[2], sign(body, key))) return false;
  return Number(parts[1]) > Date.now() / 1000;
}

export async function authed() {
  return valid((await cookies()).get(COOKIE)?.value);
}

export const deny = () => Response.json({ error: "Kunci akses diperlukan." }, { status: 401, headers: { "Cache-Control": "no-store" } });
