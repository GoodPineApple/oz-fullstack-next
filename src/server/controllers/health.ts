import "server-only";
import { missingKeyNames, type ServerEnv } from "../config/env";
import { json, type Handler } from "../lib/http";

/**
 * GET /api/health — 서버가 켜졌는지 · 어느 모드인지 · 비어 있는 키(이름만, 값은 넣지 않음).
 * 운영에서 키가 비었으면 다른 주소처럼 503(handle의 준비 확인)이라 여기까지 오지 않음.
 */
export interface HealthController {
  get: Handler;
}

export function createHealthController(env: Pick<ServerEnv, "mode" | "missing">): HealthController {
  return {
    get: async () => json({ status: "ok", mode: env.mode, missing: missingKeyNames(env) }),
  };
}
