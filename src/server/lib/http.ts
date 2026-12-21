import "server-only";

/**
 * 응답 만들기 — 성공은 { data }(DAY 51~), 본문 없는 성공은 204.
 * controllers는 표준 Response만 돌려줍니다(Next.js 없이 node --test로 부를 수 있게).
 */
export function json<T>(data: T, init: { status?: number; headers?: HeadersInit } = {}): Response {
  return Response.json({ data }, { status: init.status ?? 200, headers: init.headers });
}

export function noContent(headers?: HeadersInit): Response {
  return new Response(null, { status: 204, headers });
}

/** route.ts가 받는 두 번째 인자 — 주소의 [id] 같은 값(Next.js 16은 Promise) */
export interface RouteContext {
  params: Promise<Record<string, string | string[] | undefined>>;
}

/** controller 함수 하나의 모양 — 표준 Request를 받아 Response를 돌려줌 */
export type Handler = (request: Request, context: RouteContext) => Promise<Response>;
