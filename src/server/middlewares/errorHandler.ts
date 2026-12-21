import "server-only";
import { ValidationError } from "@/shared/lib/fields";
import { HttpError } from "../lib/httpError";
import type { Logger } from "../lib/logger";

/**
 * 오류 처리 한 곳(DAY 57의 errorHandler) — 어디서 던진 오류든 여기서 응답 하나로.
 *   HttpError        → 그 상태 코드 { error: { message } } (+ fields · missing · 헤더)
 *   ValidationError  → 400 { error: { message, fields } } — models 규칙에 맞지 않는 입력
 *   그 밖의 오류     → 로그에만 자세히, 응답은 500 「서버에서 오류가 났습니다」(SQL · 스택을 밖에 보이지 않음)
 */
export function toErrorResponse(error: unknown, logger: Logger, request: { method: string; path: string }): Response {
  if (error instanceof ValidationError) {
    return Response.json({ error: { message: error.message, fields: error.fields } }, { status: 400 });
  }
  if (error instanceof HttpError) {
    const body = {
      error: {
        message: error.message,
        ...(error.fields ? { fields: error.fields } : {}),
        ...(error.missing ? { missing: error.missing } : {}),
      },
    };
    return Response.json(body, { status: error.status, headers: error.headers });
  }
  logger.error("처리하지 못한 오류", error, { method: request.method, path: request.path });
  return Response.json({ error: { message: "서버에서 오류가 났습니다" } }, { status: 500 });
}
