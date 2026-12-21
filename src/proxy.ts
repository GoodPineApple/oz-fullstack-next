import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/shared/config/app";
import { paths } from "@/shared/config/paths";

/**
 * 로그인 화면으로 보내기만 — /me 아래 주소에 로그인 쿠키가 없으면 /login?next=지금 주소.
 * 쿠키가 있는지만 봅니다(Next.js 문서가 권하는 「낙관적 확인」). 토큰이 맞는지 · 세션이 살아 있는지는
 * /api의 requireAuth(src/server/middlewares/requireAuth.ts)가 확인하고, 화면은 RequireAuth가 한 번 더 봅니다.
 */
export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();
  return NextResponse.redirect(new URL(paths.login(request.nextUrl.pathname), request.url));
}

export const config = {
  matcher: ["/me/:path*"],
};
