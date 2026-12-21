import "server-only";

/** 서버의 정해 둔 값 — 바꿀 때는 여기 한 곳(환경 변수로 바꾸는 값은 env.ts의 SERVER_ENV_DEFAULTS) */

/**
 * 요청 본문의 최대 크기 — 넘으면 413(express.json({ limit })의 몫, DAY57).
 * 수업 코드는 10kb지만, 글 본문이 10,000자까지이고 한글은 한 글자가 3바이트(약 30KB)라 32kb(oz-fullstack-express와 같음)
 */
export const BODY_LIMIT_BYTES = 32 * 1024;

/** bcrypt 작업 계수(DAY55와 같음) — 높일수록 해시가 느려져 무차별 대입이 어려움 */
export const BCRYPT_ROUNDS = 10;

/** 요청 제한 — windowSeconds 동안 max번까지 */
export interface RateLimitRule {
  readonly windowSeconds: number;
  readonly max: number;
}

/** 로그인 실패 — 같은 IP에서 15분 동안 5번 실패하면 그 뒤 로그인 요청은 429(DAY57의 loginLimiter, 성공은 세지 않음) */
export const LOGIN_LIMIT: RateLimitRule = { windowSeconds: 15 * 60, max: 5 };

/** /api 전체 — 같은 IP에서 1분 동안 300번(화면 한 장이 /api를 서너 번 부름) */
export const API_LIMIT: RateLimitRule = { windowSeconds: 60, max: 300 };
