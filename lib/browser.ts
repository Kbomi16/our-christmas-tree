import { cookies } from "next/headers";

export const visitorCookie = "tree_visitor";
export const editCookie = "tree_edit";

const cookieAge = 60 * 60 * 24 * 365;

export function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: cookieAge,
    secure: process.env.NODE_ENV === "production",
  };
}

export async function readBrowserCookies() {
  const store = await cookies();
  return {
    visitor: store.get(visitorCookie)?.value ?? "",
    edit: store.get(editCookie)?.value ?? "",
  };
}

export async function ensureVisitorCookie() {
  const store = await cookies();
  const current = store.get(visitorCookie)?.value ?? "";
  if (current) return current;
  const next = crypto.randomUUID();
  store.set(visitorCookie, next, cookieOptions());
  return next;
}

export async function setEditCookie(secret: string) {
  (await cookies()).set(editCookie, secret, cookieOptions());
}

export function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
