import type { Me } from "@/models/user";
import type { AuthApi } from "../contracts";
import type { HttpClient } from "./client";

/**
 * 로그인 — 서버가 httpOnly 쿠키에 토큰을 담고, 화면은 「누가 로그인했는지」만 압니다.
 *   처음 구독할 때 GET /api/auth/me 로 지금 상태를 읽고, 가입 · 로그인 · 로그아웃 뒤에는 받은 값으로 알림
 *   다른 요청이 401이면(세션이 끝남) 로그아웃된 것으로 알림
 */
export function createHttpAuth(client: HttpClient): AuthApi {
  const listeners = new Set<(user: Me | null) => void>();
  let current: Me | null = null;
  let loaded: Promise<void> | null = null;

  function set(user: Me | null) {
    current = user;
    for (const listener of listeners) listener(user);
  }

  // 지금 로그인 상태 — 401(로그인하지 않음)이면 null. 서버에 닿지 못해도 로그아웃 상태로 그림(다음 요청에서 오류 문장이 보임)
  async function loadMe() {
    try {
      set(await client.request<Me>("GET", "/auth/me"));
    } catch {
      set(null);
    }
  }

  client.onUnauthorized(() => {
    if (current) set(null);
  });

  async function signIn(input: { email: string; password: string }): Promise<Me> {
    const user = await client.request<Me>("POST", "/auth/login", input);
    set(user);
    return user;
  }

  return {
    onChange(listener) {
      listeners.add(listener);
      if (!loaded) loaded = loadMe();
      else void loaded.then(() => listener(current));
      return () => listeners.delete(listener);
    },

    signUp: async (input) => {
      await client.request("POST", "/auth/signup", input);
      return signIn({ email: input.email, password: input.password });
    },

    signIn,

    signOut: async () => {
      await client.request<void>("POST", "/auth/logout");
      set(null);
    },
  };
}
