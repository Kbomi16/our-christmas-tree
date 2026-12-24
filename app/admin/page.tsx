import { colors, shapes, type Color, type Shape } from "../../lib/ornaments";
import { isAdmin } from "../../lib/admin";
import { treeClient } from "../../lib/supabase";
import Login from "./Login";
import Preview from "./Preview";

export const dynamic = "force-dynamic";

const formatDate = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul", month: "long", day: "numeric", hour: "numeric", minute: "2-digit",
});

export default async function AdminPage() {
  if (!await isAdmin()) return <Login />;
  const client = treeClient();
  const { data, error } = client
    ? await client.from("ornaments")
      .select("id, nickname, memo, shape, color, created_at")
      .order("id", { ascending: false })
    : { data: null, error: new Error("supabase") };

  return (
    <main className="admin">
      <h1>등록된 장식</h1>
      <p className="description">미리보기는 화면에만 50개 완료 연출을 보여 주고, 저장된 장식은 바꾸지 않습니다.</p>
      <Preview />
      {error || !data ? <p>장식을 불러오지 못했어요.</p> : (
        <ol className="admin-list">
          {data.map(item => (
            <li key={item.id}>
              <strong>{item.nickname}</strong>
              <span>{colors[item.color as Color].name} {shapes[item.shape as Shape]}</span>
              <p>{item.memo}</p>
              <time dateTime={item.created_at}>{formatDate.format(Date.parse(item.created_at))} (KST)</time>
            </li>
          ))}
        </ol>
      )}
    </main>
  );
}
