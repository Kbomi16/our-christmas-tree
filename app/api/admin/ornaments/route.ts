import { isAdmin } from "../../../../lib/admin";
import { adminClient } from "../../../../lib/supabase-admin";

export async function POST(request: Request) {
  if (!await isAdmin()) return Response.json({ error: "관리자만 할 수 있어요." }, { status: 401 });
  const client = adminClient();
  if (!client) return Response.json({ error: "저장소를 준비하지 못했어요." }, { status: 503 });

  const body = await request.json().catch(() => null) as { id?: number; action?: string } | null;
  const id = Number(body?.id);
  if (!Number.isInteger(id) || id < 1 || (body?.action !== "delete" && body?.action !== "restore")) {
    return Response.json({ error: "요청을 확인해 주세요." }, { status: 400 });
  }

  const deleted_at = body.action === "delete" ? new Date().toISOString() : null;
  const { data, error } = await client.from("ornaments").update({ deleted_at }).eq("id", id)
    .select("id, deleted_at").maybeSingle();
  if (error || !data) return Response.json({ error: "장식을 바꾸지 못했어요." }, { status: 500 });
  return Response.json({ id: data.id, deletedAt: data.deleted_at });
}
