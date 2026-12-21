import "server-only";
import { missingKeyNames, type ServerEnv } from "../config/env";
import { httpError } from "../lib/httpError";

/**
 * 준비 확인 — 운영(NODE_ENV=production)인데 쓸 수 없는 환경 변수가 있으면 /api 전체가 503.
 * 응답에는 키 이름만(값은 넣지 않음) : { error: { message, missing: ["DB_HOST", …] } }
 * 개발에서는 늘 통과 — 빈 키는 memory 모드 · 임시 값으로 켜짐(config/env.ts)
 */
export function assertReady(env: Pick<ServerEnv, "ready" | "missing">): void {
  if (!env.ready) {
    throw httpError(503, "서버 설정이 끝나지 않았습니다 — 비어 있는 환경 변수를 넣고 다시 배포하세요", {
      missing: missingKeyNames(env),
    });
  }
}
