import { authed, deny } from "@/lib/auth";
import { endpoints, project } from "@config";

export async function GET() {
  if (!(await authed())) return deny();
  const paths: Record<string, Record<string, unknown>> = {};
  for (const e of endpoints) {
    paths[e.path] ??= {};
    paths[e.path][e.method.toLowerCase()] = {
      summary: e.title, description: `${e.summary}\n\nAlasan: ${e.why}`, tags: [e.group],
      ...(e.auth.startsWith("staf") ? { security: [{ bearer: [] }] } : {}),
      ...(e.sampleBody ? { requestBody: { content: { "application/json": { example: e.sampleBody } } } } : {}),
      responses: Object.fromEntries(e.responses.map(r => [String(r.code), {
        description: r.meaning, ...(r.example ? { content: { "application/json": { example: r.example } } } : {}),
      }])),
    };
  }
  const doc = {
    openapi: "3.1.0",
    info: { title: `${project.name} API`, version: project.version, description: `${project.longName} · ${project.team}` },
    servers: [{ url: process.env.PORTAL_TARGET_URL || "https://ankara-nusantara.vercel.app" }],
    components: { securitySchemes: { bearer: { type: "http", scheme: "bearer", description: "Token sesi Supabase" } } },
    paths,
  };
  return new Response(JSON.stringify(doc, null, 2), {
    headers: { "Content-Type": "application/json", "Content-Disposition": "attachment; filename=ankara-openapi.json" },
  });
}
