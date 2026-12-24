import { adminClient } from "./supabase-admin";
import {
  ensureVisitorCookie, isUuid, readBrowserCookies, setEditCookie,
} from "./browser";
import { hashEditSecret, newEditSecret, secretsMatch } from "./edit-secret";
import { publicColumns, toOrnament, type OrnamentRow } from "./ornament-row";
import type { Ornament } from "./ornaments";

export type MineRow = OrnamentRow & {
  visitor_id: string | null;
  browser_key: string | null;
  edit_secret_hash: string | null;
  deleted_at: string | null;
};

const mineColumns = `${publicColumns}, visitor_id, browser_key, edit_secret_hash, deleted_at`;

export type MineState = {
  hung: boolean;
  deleted: boolean;
  editable: boolean;
  ornament: Ornament | null;
};

async function findMine(visitor: string, browserKey: string, editSecret: string) {
  const client = adminClient();
  if (!client) throw new Error("supabase");

  if (editSecret) {
    const { data } = await client.from("ornaments").select(mineColumns)
      .eq("edit_secret_hash", hashEditSecret(editSecret)).maybeSingle();
    if (data) return data as MineRow;
  }
  if (browserKey) {
    const { data } = await client.from("ornaments").select(mineColumns)
      .eq("browser_key", browserKey).maybeSingle();
    if (data) return data as MineRow;
  }
  if (visitor) {
    const { data } = await client.from("ornaments").select(mineColumns)
      .eq("visitor_id", visitor).maybeSingle();
    if (data) return data as MineRow;
  }
  return null;
}

export async function loadMine(localVisitor: string): Promise<MineState> {
  const browserKey = await ensureVisitorCookie();
  const cookies = await readBrowserCookies();
  const visitor = isUuid(localVisitor) ? localVisitor : "";
  const row = await findMine(visitor, browserKey, cookies.edit);
  if (!row) return { hung: false, deleted: false, editable: false, ornament: null };

  const deleted = Boolean(row.deleted_at);
  const ownsBySecret = Boolean(cookies.edit && row.edit_secret_hash && secretsMatch(cookies.edit, row.edit_secret_hash));
  const ownsByBrowser = row.browser_key === browserKey || row.visitor_id === visitor;
  const editable = !deleted && ownsBySecret;

  if (!deleted && ownsByBrowser && (!row.edit_secret_hash || !ownsBySecret)) {
    const secret = newEditSecret();
    const client = adminClient();
    if (!client) throw new Error("supabase");
    const patch: { edit_secret_hash: string; browser_key?: string } = { edit_secret_hash: hashEditSecret(secret) };
    if (!row.browser_key) patch.browser_key = browserKey;
    const query = client.from("ornaments").update(patch).eq("id", row.id).is("deleted_at", null);
    const { data, error } = row.edit_secret_hash
      ? await query.eq("edit_secret_hash", row.edit_secret_hash).select(publicColumns).maybeSingle()
      : await query.is("edit_secret_hash", null).select(publicColumns).maybeSingle();
    if (error) throw error;
    if (data) {
      await setEditCookie(secret);
      return { hung: true, deleted: false, editable: true, ornament: toOrnament(data as OrnamentRow) };
    }
  }

  return {
    hung: true,
    deleted,
    editable,
    ornament: deleted ? null : toOrnament(row),
  };
}

export async function ownedOrnament() {
  const cookies = await readBrowserCookies();
  if (!cookies.edit) return null;
  const client = adminClient();
  if (!client) throw new Error("supabase");
  const { data, error } = await client.from("ornaments").select(mineColumns)
    .eq("edit_secret_hash", hashEditSecret(cookies.edit)).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const row = data as MineRow;
  if (!secretsMatch(cookies.edit, row.edit_secret_hash ?? "")) return null;
  return row;
}
