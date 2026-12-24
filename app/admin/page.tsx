import { isAdmin } from "../../lib/admin";
import { adminClient } from "../../lib/supabase-admin";
import Login from "./Login";
import Ornaments, { type AdminOrnament } from "./Ornaments";
import Preview from "./Preview";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!await isAdmin()) return <Login />;
  const client = adminClient();
  const { data, error } = client
    ? await client.from("ornaments")
      .select("id, nickname, memo, shape, color, created_at, deleted_at")
      .order("id", { ascending: false })
    : { data: null, error: new Error("supabase") };

  return (
    <main className="admin">
      <h1>등록된 장식</h1>
      <p className="description">미리보기는 화면에만 50개 완료 연출을 보여 주고, 저장된 장식은 바꾸지 않습니다. 삭제한 장식은 트리와 목록에서 숨기고, 여기에서 다시 복구할 수 있습니다.</p>
      <Preview />
      {error || !data ? <p>장식을 불러오지 못했어요.</p> : <Ornaments items={data as AdminOrnament[]} />}
    </main>
  );
}
