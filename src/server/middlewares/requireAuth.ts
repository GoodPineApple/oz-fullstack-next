import "server-only";
import type { SessionCookie } from "../lib/cookies";
import { HttpError, httpError } from "../lib/httpError";
import type { AuthService, SessionUser } from "../services";

/**
 * 로그인 확인(DAY 55 · 60의 requireAuth) — 쿠키에서 토큰을 꺼내 auth 서비스로 확인하고 { id, sid }를 돌려줍니다.
 * controllers가 로그인이 필요한 일의 맨 앞에서 부릅니다 : const user = await requireAuth(request)
 * 401 문장 : 로그인이 필요합니다 · 토큰이 만료되었습니다 · 토큰이 올바르지 않습니다 · 로그인 세션이 없습니다. 다시 로그인하세요
 */
export type RequireAuth = (request: Request) => Promise<SessionUser>;

export function createRequireAuth(auth: Pick<AuthService, "authenticate">, cookie: SessionCookie): RequireAuth {
  return async (request) => {
    const token = cookie.read(request);
    try {
      return await auth.authenticate(token);
    } catch (error) {
      // 쿠키는 있는데 쓸 수 없음(만료 · 로그아웃한 세션) — 쿠키도 지우라고 함(proxy.ts는 쿠키가 있는지만 보므로)
      if (token && error instanceof HttpError && error.status === 401) {
        throw httpError(401, error.message, { headers: { "Set-Cookie": cookie.clear() } });
      }
      throw error;
    }
  };
}
