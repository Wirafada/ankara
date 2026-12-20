import { authed, deny } from "@/lib/auth";
import { driveReady, tracker } from "@/lib/drive";

export async function GET() {
  if (!(await authed())) return deny();
  if (!driveReady()) return Response.json({ error: "GOOGLE_SERVICE_ACCOUNT_JSON belum diatur." }, { status: 503 });
  try { return Response.json({ members: await tracker() }, { headers: { "Cache-Control": "no-store" } }); }
  catch (e) { return Response.json({ error: (e as Error).message }, { status: 502 }); }
}
