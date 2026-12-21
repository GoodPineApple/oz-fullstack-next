import "server-only";
import type { Handler } from "../lib/http";
import { notFound } from "../lib/httpError";

/** 없는 /api 주소 — src/app/api/[...path]/route.ts가 모든 메서드에 씀(DAY 51의 notFound 미들웨어) */
export const notFoundHandler: Handler = async () => {
  throw notFound("없는 주소입니다");
};
