import { loadMine } from "../../../../lib/mine";
import { adminClient } from "../../../../lib/supabase-admin";

export async function POST(request: Request) {
  if (!adminClient()) return Response.json({ error: "저장소를 준비하지 못했어요." }, { status: 503 });
  const body = await request.json().catch(() => null) as { visitor?: string } | null;
  try {
    return Response.json(await loadMine(body?.visitor ?? ""));
  } catch {
    return Response.json({ error: "내 장식을 확인하지 못했어요." }, { status: 500 });
  }
}
