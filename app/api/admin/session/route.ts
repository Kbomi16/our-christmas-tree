import { isAdmin } from "../../../../lib/admin";

export async function GET() {
  if (!await isAdmin()) return new Response(null, { status: 401 });
  return Response.json({ ok: true });
}
