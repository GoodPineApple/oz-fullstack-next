import "server-only";
import { forbidden } from "../lib/httpError";

/**
 * 같은 출처 확인 — 쓰기 요청(POST · PATCH · DELETE)은 이 앱의 화면에서 온 것만 받음(CSRF 막기의 둘째 겹).
 * 첫째 겹은 쿠키의 SameSite=Lax(다른 사이트의 쓰기 요청에는 쿠키가 붙지 않음).
 * Origin 머리의 호스트를 이 요청을 받은 호스트(X-Forwarded-Host, 없으면 Host)와 비교 — Next.js의 Server Actions와 같은 방법(Next.js 문서 Data Security).
 * request.url은 쓰지 않음 — 브라우저가 연 주소가 아니라 http://localhost:3201 같은 서버 안의 주소일 수 있어서(next dev에서 Host를 바꿔 보내도 그대로).
 * 화면과 API가 한 주소(같은 출처)라 Express 판의 cors 허용 목록 대신 이것 하나 — 브라우저는 쓰기 요청에 Origin을 붙여 보냄.
 * Origin이 없는 요청(curl · 서버끼리)은 그대로 둠 — 쿠키가 없으면 어차피 로그인 확인에서 401.
 */
const READ_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export interface OriginInfo {
  method: string;
  /** 이 요청을 받은 호스트(예 : localhost:3201) — requestHost()가 읽음 */
  selfHost: string;
  /** Origin 머리 — 없으면 null */
  origin: string | null;
  /** Sec-Fetch-Site 머리(브라우저가 붙임) — same-origin · same-site · cross-site · none */
  fetchSite: string | null;
}

/** 이 요청을 받은 호스트 — 프록시가 넣는 X-Forwarded-Host(여럿이면 맨 앞) → Host → request.url 차례 */
export function requestHost(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  return (forwarded || request.headers.get("host") || new URL(request.url).host).toLowerCase();
}

/** Origin 머리의 호스트 — 「null」(파일 · 샌드박스에서 보낸 요청)처럼 주소가 아니면 null */
function hostOf(origin: string): string | null {
  try {
    return new URL(origin).host.toLowerCase();
  } catch {
    return null;
  }
}

export function assertSameOrigin(info: OriginInfo): void {
  if (READ_METHODS.has(info.method)) return;
  const crossSite = info.fetchSite === "cross-site" || (info.origin !== null && hostOf(info.origin) !== info.selfHost);
  if (crossSite) throw forbidden("다른 사이트에서 보낸 요청은 받지 않습니다");
}
