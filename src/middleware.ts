import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { newSessionToken, SESSION_COOKIE, SESSION_TOKEN_RE } from "@/lib/session-token";

export function middleware(req: NextRequest) {
  const current = req.cookies.get(SESSION_COOKIE)?.value ?? "";
  if (SESSION_TOKEN_RE.test(current)) return NextResponse.next();

  const token = newSessionToken();
  const requestHeaders = new Headers(req.headers);
  const kept = req.cookies.getAll().filter((cookie) => cookie.name !== SESSION_COOKIE);
  requestHeaders.set("cookie", [...kept.map((cookie) => `${cookie.name}=${cookie.value}`), `${SESSION_COOKIE}=${token}`].join("; "));
  const res = NextResponse.next({ request: { headers: requestHeaders } });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
  });
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
