import "server-only";
import type { Logger } from "../lib/logger";

/**
 * 요청 로그 — morgan의 몫(메서드 · 주소 · 상태 코드 · 걸린 시간).
 * 운영에서만 찍습니다 — 개발에서는 next dev가 같은 줄(GET /api/posts 200 in 12ms)을 이미 찍어서.
 */
export function logRequest(
  logger: Logger,
  production: boolean,
  request: { method: string; path: string },
  status: number,
  milliseconds: number,
): void {
  if (production) logger.info(`${request.method} ${request.path} ${status} ${milliseconds}ms`);
}
