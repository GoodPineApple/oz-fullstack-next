import "server-only";

/**
 * 요청한 사람의 IP — 요청 제한(rate limit)의 키.
 * Vercel은 X-Forwarded-For를 요청한 쪽의 공개 IP로 덮어씁니다(Vercel 문서 Request headers). 다른 곳에 배포하면 앞의 프록시가 이 머리를 덮어쓰는지 확인 — docs/DEPLOY.md.
 * 머리가 없으면(내 컴퓨터에서 직접 부름) "local" 하나로 셈.
 */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim() || "local";
  return request.headers.get("x-real-ip")?.trim() || "local";
}
