import { parseDraft } from "../../../lib/ornaments";
import { adminClient } from "../../../lib/supabase-admin";
import { publicColumns, toOrnament, type OrnamentRow } from "../../../lib/ornament-row";
import { loadMine, ownedOrnament } from "../../../lib/mine";
import { ensureVisitorCookie, isUuid, setEditCookie } from "../../../lib/browser";
import { hashEditSecret, newEditSecret } from "../../../lib/edit-secret";

export async function POST(request: Request) {
  const client = adminClient();
  if (!client) return Response.json({ error: "저장소를 준비하지 못했어요." }, { status: 503 });

  const body = await request.json().catch(() => null) as { visitor?: string } | null;
  const draft = parseDraft(body);
  const visitor = typeof body?.visitor === "string" ? body.visitor : "";
  if (!draft || !isUuid(visitor)) {
    return Response.json({ error: "닉네임과 메모를 확인해 주세요." }, { status: 400 });
  }

  const mine = await loadMine(visitor);
  if (mine.hung) {
    return Response.json({
      error: mine.deleted
        ? "삭제된 장식은 다시 등록할 수 없어요."
        : "이 브라우저에서는 장식을 하나만 달 수 있어요.",
    }, { status: 409 });
  }

  const browserKey = await ensureVisitorCookie();
  const secret = newEditSecret();
  const { data, error } = await client.from("ornaments").insert({
    shape: draft.shape,
    color: draft.color,
    nickname: draft.nickname,
    memo: draft.memo,
    visitor_id: visitor,
    browser_key: browserKey,
    edit_secret_hash: hashEditSecret(secret),
  }).select(publicColumns).single();

  if (error || !data) {
    const duplicate = error?.code === "23505";
    return Response.json({
      error: duplicate ? "이 브라우저에서는 장식을 하나만 달 수 있어요." : "장식을 달지 못했어요.",
    }, { status: duplicate ? 409 : 500 });
  }

  await setEditCookie(secret);
  return Response.json({ ornament: toOrnament(data as OrnamentRow) });
}

export async function PATCH(request: Request) {
  const client = adminClient();
  if (!client) return Response.json({ error: "저장소를 준비하지 못했어요." }, { status: 503 });

  const draft = parseDraft(await request.json().catch(() => null));
  if (!draft) return Response.json({ error: "닉네임과 메모를 확인해 주세요." }, { status: 400 });

  const row = await ownedOrnament();
  if (!row) return Response.json({ error: "내 장식만 수정할 수 있어요." }, { status: 403 });
  if (row.deleted_at) return Response.json({ error: "삭제된 장식은 수정할 수 없어요." }, { status: 403 });

  const { data, error } = await client.from("ornaments").update({
    shape: draft.shape,
    color: draft.color,
    nickname: draft.nickname,
    memo: draft.memo,
  }).eq("id", row.id).is("deleted_at", null).select(publicColumns).maybeSingle();

  if (error || !data) return Response.json({ error: "장식을 수정하지 못했어요." }, { status: 500 });
  return Response.json({ ornament: toOrnament(data as OrnamentRow) });
}
