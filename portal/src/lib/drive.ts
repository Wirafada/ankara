import { createSign } from "node:crypto";
import { members } from "@config";

type Account = { client_email: string; private_key: string };
let cached: { token: string; until: number } | null = null;

function account(): Account | null {
  try {
    const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
    if (!raw) return null;
    const a = JSON.parse(raw) as Account;
    return a.client_email && a.private_key ? a : null;
  } catch { return null; }
}
export const driveReady = () => account() !== null;
export const serviceEmail = () => account()?.client_email ?? null;

async function token() {
  if (cached && cached.until > Date.now() + 60000) return cached.token;
  const a = account();
  if (!a) throw new Error("Akun layanan Google belum diatur");
  const now = Math.floor(Date.now() / 1000);
  const enc = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const unsigned = `${enc({ alg: "RS256", typ: "JWT" })}.${enc({
    iss: a.client_email, scope: "https://www.googleapis.com/auth/drive.readonly",
    aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600,
  })}`;
  const sig = createSign("RSA-SHA256").update(unsigned).sign(a.private_key.replace(/\\n/g, "\n"), "base64url");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${sig}` }),
    signal: AbortSignal.timeout(10000),
  });
  const data = await res.json();
  if (!res.ok) throw new Error("Gagal masuk ke Google");
  cached = { token: data.access_token, until: Date.now() + data.expires_in * 1000 };
  return cached.token;
}

type File = { id: string; name: string; mimeType: string; modifiedTime: string; webViewLink?: string };
async function children(folder: string): Promise<File[]> {
  if (!/^[\w-]{10,}$/.test(folder)) return [];
  const q = encodeURIComponent(`'${folder}' in parents and trashed = false`);
  const res = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&pageSize=200&fields=files(id,name,mimeType,modifiedTime,webViewLink)&orderBy=modifiedTime desc`, {
    headers: { Authorization: `Bearer ${await token()}` }, signal: AbortSignal.timeout(10000), cache: "no-store",
  });
  if (!res.ok) throw new Error("Folder belum dibagikan ke akun layanan");
  return (await res.json()).files as File[];
}

const FOLDER = "application/vnd.google-apps.folder";

/** Jumlah file per anggota per jenis data, plus 5 file terbaru. Hanya membaca. */
export async function tracker() {
  return Promise.all(members.map(async m => {
    const types = (await children(m.drive)).filter(f => f.mimeType === FOLDER);
    const perType = await Promise.all(types.map(async t => {
      const files = (await children(t.id)).filter(f => f.mimeType !== FOLDER);
      return { jenis: t.name, jumlah: files.length, folder: `https://drive.google.com/drive/folders/${t.id}`, terbaru: files.slice(0, 3) };
    }));
    return { anggota: m.name, folder: `https://drive.google.com/drive/folders/${m.drive}`, total: perType.reduce((s, t) => s + t.jumlah, 0), perType };
  }));
}
