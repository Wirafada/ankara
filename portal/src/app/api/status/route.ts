import { authed, deny } from "@/lib/auth";
import { notionReady } from "@/lib/notion";
import { driveReady, serviceEmail } from "@/lib/drive";

const target = () => process.env.PORTAL_TARGET_URL || "https://ankara-nusantara.vercel.app";

export async function GET() {
  if (!(await authed())) return deny();
  let app: unknown = null;
  try {
    const res = await fetch(target() + "/api/health", { signal: AbortSignal.timeout(6000), cache: "no-store" });
    app = res.ok ? await res.json() : { status: `HTTP ${res.status}` };
  } catch { app = { status: "tidak terjangkau" }; }
  return Response.json({
    target: target(),
    portal: { notion: notionReady(), drive: driveReady(), serviceEmail: serviceEmail() },
    app,
  }, { headers: { "Cache-Control": "no-store" } });
}
