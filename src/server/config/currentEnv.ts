import "server-only";
import { readServerEnv } from "./env";

/**
 * 지금 켜진 서버의 환경 변수 — .env.local(배포는 Vercel의 Environment Variables)의 값.
 * process.env를 읽는 곳은 서버에서 여기 하나입니다(npm run check가 막음). 키 목록은 env.ts의 SERVER_ENV_GROUPS와 같아야 합니다.
 * NEXT_PUBLIC_이 없는 이름이라 브라우저 코드에는 들어가지 않습니다(이 파일은 server-only).
 */
export const serverEnv = readServerEnv(
  {
    DB_HOST: process.env.DB_HOST,
    DB_PORT: process.env.DB_PORT,
    DB_NAME: process.env.DB_NAME,
    DB_USER: process.env.DB_USER,
    DB_PASSWORD: process.env.DB_PASSWORD,
    DB_SSL: process.env.DB_SSL,
    JWT_SECRET: process.env.JWT_SECRET,
    REDIS_URL: process.env.REDIS_URL,
    APP_NAME: process.env.APP_NAME,
    SESSION_TTL_SECONDS: process.env.SESSION_TTL_SECONDS,
    CACHE_TTL_SECONDS: process.env.CACHE_TTL_SECONDS,
  },
  process.env.NODE_ENV,
);
