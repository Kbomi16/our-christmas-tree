import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const adminCookie = "tree_admin";

function secret() {
  return process.env.ADMIN_PASSWORD?.trim() ?? "";
}

function token(password: string) {
  return createHmac("sha256", password).update("tree-admin").digest("hex");
}

export function passwordMatches(input: string) {
  const password = secret();
  if (!password || !input) return false;
  const left = Buffer.from(token(input));
  const right = Buffer.from(token(password));
  return left.length === right.length && timingSafeEqual(left, right);
}

export function sessionToken() {
  const password = secret();
  return password ? token(password) : "";
}

export async function isAdmin() {
  const password = secret();
  const value = (await cookies()).get(adminCookie)?.value ?? "";
  if (!password || !value) return false;
  const left = Buffer.from(value);
  const right = Buffer.from(token(password));
  return left.length === right.length && timingSafeEqual(left, right);
}
