import "server-only";
import { API_LIMIT, LOGIN_LIMIT, type RateLimitRule } from "../config/constants";
import type { RateLimiter } from "../infra/ports";
import type { Handler } from "../lib/http";
import { httpError } from "../lib/httpError";
import { clientIp } from "./clientIp";

/**
 * 요청 제한 — DAY 57의 express-rate-limit 몫. 세는 곳은 RateLimiter 포트(Redis · memory)라 서버가 여럿이어도 같은 수를 봄.
 *   api(ip)          /api 전체 — 1분에 300번을 넘으면 429
 *   login(handler)   로그인 — 같은 IP에서 15분 동안 실패 5번이면 그 뒤 로그인 요청은 429(성공은 세지 않음 — skipSuccessfulRequests)
 */
export interface RateLimits {
  api(ip: string): Promise<void>;
  login(handler: Handler): Handler;
}

const tooMany = (message: string, rule: RateLimitRule) =>
  httpError(429, message, { headers: { "Retry-After": String(rule.windowSeconds) } });

export function createRateLimits(
  limiter: RateLimiter,
  rules: { api: RateLimitRule; login: RateLimitRule } = { api: API_LIMIT, login: LOGIN_LIMIT },
): RateLimits {
  return {
    async api(ip) {
      const count = await limiter.hit(`api:${ip}`, rules.api.windowSeconds);
      if (count > rules.api.max) throw tooMany("요청이 너무 많습니다. 잠시 뒤 다시 시도하세요", rules.api);
    },

    login(handler) {
      return async (request, context) => {
        const key = `login:${clientIp(request)}`;
        if ((await limiter.count(key)) >= rules.login.max) {
          throw tooMany("로그인 시도가 너무 많습니다. 잠시 뒤 다시 시도하세요", rules.login);
        }
        let response: Response;
        try {
          response = await handler(request, context);
        } catch (error) {
          await limiter.hit(key, rules.login.windowSeconds); // 실패(던진 오류)만 셈
          throw error;
        }
        if (response.status >= 400) await limiter.hit(key, rules.login.windowSeconds);
        return response;
      };
    },
  };
}
