import { parseDraft } from "../../../lib/ornaments";
import { treeStore } from "../../../lib/store";

export const runtime = "nodejs";

export function GET(request: Request) {
  const page = Number(new URL(request.url).searchParams.get("page"));
  if (!Number.isInteger(page) || page < 0 || page > 1_000_000) {
    return new Response(null, { status: 400 });
  }
  return Response.json(treeStore().list(page), {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return new Response(null, { status: 415 });
  }
  const draft = parseDraft(await request.json().catch(() => null));
  if (!draft) return Response.json({ error: "입력 내용을 확인해 주세요." }, { status: 400 });
  return Response.json(treeStore().add(draft), { status: 201 });
}
