import { adminCookie, passwordMatches, sessionToken } from "../../../../lib/admin";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as { password?: string } | null;
  if (!passwordMatches(body?.password ?? "")) {
    return Response.json({ error: "비밀번호를 확인해 주세요." }, { status: 401 });
  }
  const response = Response.json({ ok: true });
  response.headers.append("Set-Cookie", [
    `${adminCookie}=${sessionToken()}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=604800",
    process.env.NODE_ENV === "production" ? "Secure" : "",
  ].filter(Boolean).join("; "));
  return response;
}
