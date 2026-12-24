import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export function hashEditSecret(secret: string) {
  return createHash("sha256").update(secret).digest("hex");
}

export function newEditSecret() {
  return randomBytes(32).toString("hex");
}

export function secretsMatch(secret: string, hash: string) {
  const left = Buffer.from(hashEditSecret(secret));
  const right = Buffer.from(hash);
  return left.length === right.length && timingSafeEqual(left, right);
}
