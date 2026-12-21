import { readEnv } from "./env";

/**
 * 지금 켜진 앱의 화면 쪽 환경 변수 — .env.local(배포는 Vercel의 Environment Variables)의 값.
 * Next.js는 브라우저 코드에 process.env.NEXT_PUBLIC_… 를 이름 그대로 적은 곳만 값으로 바꿔 넣습니다
 * (문서 : 「Note that dynamic lookups will not be inlined」) — 그래서 키를 하나씩 적습니다.
 * 키 목록은 env.ts의 ENV_GROUPS · OPTIONAL_ENV와 같아야 합니다(npm run check가 비교).
 * 화면 쪽에서 process.env를 읽는 곳은 여기 하나입니다(서버 쪽은 src/server/config/currentEnv.ts — npm run check가 막음).
 */
export const env = readEnv({
  NEXT_PUBLIC_GA_ID: process.env.NEXT_PUBLIC_GA_ID,
  VERCEL_PROJECT_PRODUCTION_URL: process.env.VERCEL_PROJECT_PRODUCTION_URL,
});
