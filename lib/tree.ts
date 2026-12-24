import { capacity, type Draft, type Ornament, type TreePage } from "./ornaments";
import { publicColumns, toOrnament, type OrnamentRow } from "./ornament-row";
import { treeClient } from "./supabase";

export type MineState = {
  hung: boolean;
  deleted: boolean;
  editable: boolean;
  ornament: Ornament | null;
};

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
    .select(publicColumns, { count: "exact" })
    .order("id", { ascending: false })
    .range(from, from + size - 1);
  if (error || !data) throw error ?? new Error("supabase");
  return { items: (data as OrnamentRow[]).map(toOrnament), total: count ?? data.length };
}

async function send(path: string, method: string, body: unknown) {
  const response = await fetch(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = await response.json().catch(() => null) as { ornament?: Ornament; error?: string } | null;
  if (!response.ok || !payload?.ornament) throw new Error(payload?.error || "supabase");
  return payload.ornament;
}

export async function loadMine(visitor: string): Promise<MineState> {
  const response = await fetch("/api/ornaments/mine", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ visitor }),
  });
  const payload = await response.json().catch(() => null) as MineState | null;
  if (!response.ok || !payload) throw new Error("supabase");
  return payload;
}

export async function addOrnament(draft: Draft, visitor: string): Promise<Ornament> {
  return send("/api/ornaments", "POST", { ...draft, visitor });
}

export async function updateOrnament(draft: Draft): Promise<Ornament> {
  return send("/api/ornaments", "PATCH", draft);
}

export function watchOrnaments(onChange: () => void) {
  const client = treeClient();
  if (!client) return () => {};
  const channel = client
    .channel("ornaments")
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "ornaments" }, onChange)
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "ornaments" }, onChange)
    .subscribe(status => {
      if (status === "SUBSCRIBED") onChange();
    });
  const timer = setInterval(onChange, 4000);
  return () => {
    clearInterval(timer);
    void client.removeChannel(channel);
  };
}
