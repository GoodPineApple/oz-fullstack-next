import type { FieldErrors } from "@/shared/lib/fields";

/** 오류의 종류 — 문장이 아니라 코드로 갈라 볼 때(예 : 이미 가입한 이메일이면 로그인으로). 서버 응답의 상태 코드에서 정함 */
export type ApiErrorCode =
  | "invalid-argument"
  | "unauthenticated"
  | "permission-denied"
  | "not-found"
  | "already-exists"
  | "too-large"
  | "too-many-requests"
  | "unavailable"
  | "unknown";

/** 데이터 조회부가 던지는 오류는 모두 ApiError — 화면은 message를 그대로 보여 줌 */
export class ApiError extends Error {
  readonly code: ApiErrorCode;
  /** 서버가 보낸 상태 코드 — 서버에 닿지 못했으면 0 */
  readonly status: number;
  /** 입력 오류(400)일 때 필드마다 문장 — 서버 응답의 error.fields */
  readonly fields: FieldErrors;

  constructor(code: ApiErrorCode, message: string, status = 0, fields: FieldErrors = {}) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.fields = fields;
  }
}

const CODES: Readonly<Record<number, ApiErrorCode>> = {
  400: "invalid-argument",
  401: "unauthenticated",
  403: "permission-denied",
  404: "not-found",
  409: "already-exists",
  413: "too-large",
  429: "too-many-requests",
  503: "unavailable",
};

/** 서버 응답의 상태 코드 → 오류의 종류 */
export function codeFromStatus(status: number): ApiErrorCode {
  return CODES[status] ?? "unknown";
}
