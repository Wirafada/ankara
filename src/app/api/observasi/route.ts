import air from "../../../../docs/validasi/iku.json";
import wildlife from "../../../../docs/validasi/satwa.json";
import panel from "../../../../docs/validasi/panel.json";

// Public snapshot only. No credentials, writes or dependency on the moderation database.
export function GET() {
  return Response.json({
    version: 1,
    transparency: { href: "/api/dana", join: "region", affectsIndex: false },
    iku: air,
    panel,
    pelepasliaran: wildlife,
  });
}
