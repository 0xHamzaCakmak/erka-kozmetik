import { rows } from "../../../server/db";
export const dynamic = "force-dynamic";
export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  try {
    const [state] = await rows<{ ok: number }>(
      "SELECT EXISTS(SELECT 1 FROM pages WHERE code='P01') AND NOT EXISTS(SELECT 1 FROM schema_history WHERE completed IS NULL) AS ok",
    );
    if (state.ok) return Response.json({ ok: true }, { headers });
  } catch {}
  return Response.json({ ok: false }, { status: 503, headers });
}
