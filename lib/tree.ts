import { capacity, type Draft, type Ornament, type TreePage } from "./ornaments";
import { treeClient } from "./supabase";

type OrnamentRow = {
  id: number;
  shape: Ornament["shape"];
  color: Ornament["color"];
  nickname: string;
  memo: string;
  pos_x: number;
  pos_y: number;
  pos_z: number;
  created_at: string;
};

function toOrnament(row: OrnamentRow): Ornament {
  return {
    id: row.id,
    shape: row.shape,
    color: row.color,
    nickname: row.nickname,
    memo: row.memo,
    createdAt: Date.parse(row.created_at),
    position: { x: row.pos_x, y: row.pos_y, z: row.pos_z },
  };
}

const columns = "id, shape, color, nickname, memo, pos_x, pos_y, pos_z, created_at";

export async function listOrnaments(page: number): Promise<TreePage> {
  return listRange(page * capacity, capacity);
}

export async function listFeed(limit: number): Promise<TreePage> {
  return listRange(0, limit);
}

async function listRange(from: number, size: number): Promise<TreePage> {
  const client = treeClient();
  if (!client) throw new Error("supabase");
  const { data, error, count } = await client
    .from("ornaments")
    .select(columns, { count: "exact" })
    .order("id", { ascending: false })
    .range(from, from + size - 1);
  if (error || !data) throw error ?? new Error("supabase");
  return { items: (data as OrnamentRow[]).map(toOrnament), total: count ?? data.length };
}

export async function alreadyHung(visitor: string) {
  const client = treeClient();
  if (!client) throw new Error("supabase");
  const { data, error } = await client.rpc("already_hung", { visitor });
  if (error) throw error;
  return Boolean(data);
}

export async function addOrnament(draft: Draft, visitor: string): Promise<Ornament> {
  const client = treeClient();
  if (!client) throw new Error("supabase");
  const { data, error } = await client
    .from("ornaments")
    .insert({
      shape: draft.shape,
      color: draft.color,
      nickname: draft.nickname,
      memo: draft.memo,
      visitor_id: visitor,
    })
    .select(columns)
    .single();
  if (error || !data) throw error ?? new Error("supabase");
  return toOrnament(data as OrnamentRow);
}

export function watchOrnaments(onInsert: () => void) {
  const client = treeClient();
  if (!client) return () => {};
  const channel = client
    .channel("ornaments")
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "ornaments" }, onInsert)
    .subscribe(status => {
      if (status === "SUBSCRIBED") onInsert();
    });
  return () => {
    void client.removeChannel(channel);
  };
}
