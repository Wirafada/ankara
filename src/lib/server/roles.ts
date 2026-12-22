/**
 * SATU SUMBER KEBENARAN untuk akses per peran ANKARA.
 * Dipakai oleh route handler (src/app/api/**) lewat requireRole(). Halaman memakai PAGE_ACCESS untuk
 * menyembunyikan menu/tombol saja; keamanan sungguhan tetap di API + RLS Supabase.
 *
 * Kenapa bukan proxy.ts (dulu middleware.ts)?
 * Sesi login ANKARA disimpan di localStorage (supabase-js, storageKey "ankara.account"), bukan cookie,
 * jadi proxy di server tidak bisa melihat siapa yang login. Pemeriksaan dilakukan per permintaan API
 * memakai header Authorization: Bearer <access_token>.
 */
import { getServiceRoleSupabaseClient } from "./supabase";

/** Urutan dari hak paling sedikit. "tamu" = belum login (tidak punya baris profiles). */
export const ROLES = ["user", "contributor", "moderator", "reviewer", "admin", "organizer"] as const;
export type Role = (typeof ROLES)[number];
export type Actor = Role | "tamu";

const signedIn: Role[] = ["user", "contributor", "moderator", "reviewer", "admin", "organizer"];

/** Izin per aksi. Tambah aksi baru di sini, lalu panggil requireRole(req, "<aksi>") di route-nya. */
export const ACCESS = {
  // Kurasi berita & indeks (src/app/api/agent/curate, src/app/api/approvals)
  "kurasi:lihat": ["contributor", "moderator", "admin"],
  "kurasi:ajukan": ["contributor", "admin"],
  "kurasi:putuskan": ["moderator", "admin"],
  // Dana transparansi (src/app/api/dana POST)
  "dana:ajukan": ["admin"],
  "dana:periksa": ["reviewer"],
  "dana:lihat-bukti": ["admin", "reviewer"],
  // Laporan warga & Suara (src/app/api/citizen-reports, menyusul)
  "laporan:kirim": signedIn,
  "laporan:moderasi": ["moderator", "admin"],
  // Akun & riwayat milik sendiri (dilindungi RLS, cukup login)
  "akun:milik-sendiri": signedIn,
  // Kelola peran pengguna (sementara lewat dashboard Supabase)
  "peran:kelola": ["admin"],
  // Ruang tulis: penulis mengirim tulisannya sendiri; moderator/admin menerbitkan (gerbang persetujuan manusia).
  "tulisan:kirim": signedIn,
  "tulisan:moderasi": ["moderator", "admin"],
  // Donasi & penyaluran: uang hanya dipegang admin + pemeriksa; penyelenggara hanya mengunggah laporan penyaluran.
  // Aturan "pembuat ≠ pemeriksa" ditegakkan di fungsi database (migrasi 008).
  "donasi:kelola": ["admin", "reviewer"],
  "penyaluran:ajukan": ["admin", "organizer"],
  "penyaluran:periksa": ["admin", "reviewer"],
} as const satisfies Record<string, readonly Role[]>;
export type Permission = keyof typeof ACCESS;

/** Untuk UI: siapa yang boleh MELIHAT halaman (menu & redirect di sisi klien). */
export const PAGE_ACCESS: Record<string, readonly Actor[]> = {
  "/kurasi": ACCESS["kurasi:lihat"],
  "/donasi/admin": ["admin", "reviewer"],
  "/profil": ["tamu", ...signedIn],
};

export type Allowed = { ok: true; userId: string; role: Role; db: ReturnType<typeof getServiceRoleSupabaseClient> };
export type Denied = { ok: false; status: 401 | 403 };

/**
 * Cek token + peran. 401 = belum login / token salah, 403 = login tapi perannya tidak boleh.
 * Contoh:
 *   const who = await requireRole(req, "kurasi:putuskan");
 *   if (!who.ok) return fail(who.status);
 */
export async function requireRole(req: Request, permission: Permission): Promise<Allowed | Denied> {
  const token = req.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1];
  if (!token) return { ok: false, status: 401 };
  const db = getServiceRoleSupabaseClient();
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) return { ok: false, status: 401 };
  const { data: profile } = await db.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
  const role = (ROLES as readonly string[]).includes(profile?.role) ? (profile!.role as Role) : "user";
  if (!(ACCESS[permission] as readonly Role[]).includes(role)) return { ok: false, status: 403 };
  return { ok: true, userId: data.user.id, role, db };
}
