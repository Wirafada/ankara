// No persistence or upstream calls until this endpoint is implemented.
export function GET() {
  return Response.json(
    { error: { code: "NOT_IMPLEMENTED", message: "Endpoint belum tersedia." } },
    { status: 501, headers: { "Cache-Control": "no-store" } },
  );
}
