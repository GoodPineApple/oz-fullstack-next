import "server-only";
import { parseFields } from "@/shared/lib/fields";
import type { SessionCookie } from "../lib/cookies";
import { json, noContent, type Handler } from "../lib/http";
import { readJson } from "../middlewares/readJson";
import type { RequireAuth } from "../middlewares/requireAuth";
import { signInFields, signUpFields } from "../models";
import type { AuthService } from "../services";

/**
 * /api/auth — 가입 · 로그인 · 내 정보 · 로그아웃(DAY 55 · 60과 같은 주소).
 * 다른 점 하나 : 토큰을 본문으로 돌려주지 않고 httpOnly 쿠키에 담음(Set-Cookie) — 화면 코드는 토큰을 보지 않음(docs/DECISIONS.md)
 */
export interface AuthController {
  signup: Handler;
  login: Handler;
  me: Handler;
  logout: Handler;
}

export function createAuthController({
  auth,
  requireAuth,
  cookie,
}: {
  auth: AuthService;
  requireAuth: RequireAuth;
  cookie: SessionCookie;
}): AuthController {
  return {
    // POST /api/auth/signup — 201 { data: 나 }. 로그인은 따로(화면은 가입 뒤 바로 로그인 요청)
    signup: async (request) => {
      const input = parseFields(signUpFields, await readJson(request));
      return json(await auth.signUp(input), { status: 201 });
    },

    // POST /api/auth/login — 200 { data: 나 } + Set-Cookie(토큰)
    login: async (request) => {
      const input = parseFields(signInFields, await readJson(request));
      const { me, token } = await auth.login(input);
      return json(me, { headers: { "Set-Cookie": cookie.serialize(token) } });
    },

    // GET /api/auth/me — 로그인한 나(이메일 · 역할까지)
    me: async (request) => json(await auth.me(await requireAuth(request))),

    // POST /api/auth/logout — 세션 키를 지우고 쿠키도 지움, 204
    logout: async (request) => {
      await auth.logout(await requireAuth(request));
      return noContent({ "Set-Cookie": cookie.clear() });
    },
  };
}
