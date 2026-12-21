import "server-only";

/**
 * 로그인 쿠키 — 토큰을 담는 상자. 패키지 없이 Cookie · Set-Cookie 머리를 직접 읽고 씁니다.
 *   HttpOnly   브라우저의 JavaScript(document.cookie)가 읽지 못함 — 화면 코드가 해킹돼도 토큰을 꺼내 가지 못함
 *   SameSite=Lax  다른 사이트에서 보낸 POST · PATCH · DELETE에는 붙지 않음(CSRF를 막는 첫 겹 — 둘째 겹은 middlewares/sameOrigin)
 *   Secure     운영(https)에서만 보냄 — 개발(http://localhost)에서는 끔
 *   Max-Age    세션 TTL과 같음 — 토큰 만료 · 세션 키 TTL · 쿠키가 함께 끝남
 */
export interface SessionCookie {
  /** 쿠키 이름 — src/shared/config/app.ts의 SESSION_COOKIE */
  readonly name: string;
  /** Cookie 머리에서 토큰 꺼내기 — 없으면 null */
  read(request: Request): string | null;
  /** 로그인 — Set-Cookie 값 */
  serialize(token: string): string;
  /** 로그아웃 — 같은 이름에 빈 값 · Max-Age=0 */
  clear(): string;
}

export function createSessionCookie(options: { name: string; ttlSeconds: number; secure: boolean }): SessionCookie {
  const { name } = options;
  const attributes = ["Path=/", "HttpOnly", "SameSite=Lax", ...(options.secure ? ["Secure"] : [])].join("; ");

  return {
    name,
    read(request) {
      const header = request.headers.get("cookie");
      if (!header) return null;
      for (const part of header.split(";")) {
        const index = part.indexOf("=");
        if (index === -1) continue;
        if (part.slice(0, index).trim() === name) {
          const value = part.slice(index + 1).trim();
          return value ? decodeURIComponent(value) : null;
        }
      }
      return null;
    },
    serialize: (token) => `${name}=${encodeURIComponent(token)}; ${attributes}; Max-Age=${options.ttlSeconds}`,
    clear: () => `${name}=; ${attributes}; Max-Age=0`,
  };
}
