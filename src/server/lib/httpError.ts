import "server-only";

/**
 * 오류 하나 — 어디서든 httpError(상태 코드, 문장)를 던지면 errorHandler(middlewares) 한 곳이 응답합니다(DAY 57).
 *   throw httpError(404, "글을 찾을 수 없습니다")
 * 응답 : { error: { message } } — 입력 오류(400)는 { error: { message, fields } }, 준비 안 됨(503)은 { error: { message, missing } }
 */
export class HttpError extends Error {
  readonly status: number;
  /** 필드 이름 → 오류 문장(입력 오류일 때) */
  readonly fields?: Readonly<Record<string, string>>;
  /** 쓸 수 없는 환경 변수 이름(503일 때) — 값은 담지 않음 */
  readonly missing?: readonly string[];
  /** 응답에 붙일 헤더 — 429의 Retry-After */
  readonly headers?: Readonly<Record<string, string>>;

  constructor(status: number, message: string, options: HttpErrorOptions = {}) {
    super(message, { cause: options.cause });
    this.name = "HttpError";
    this.status = status;
    this.fields = options.fields;
    this.missing = options.missing;
    this.headers = options.headers;
  }
}

export interface HttpErrorOptions {
  fields?: Record<string, string>;
  missing?: readonly string[];
  headers?: Record<string, string>;
  cause?: unknown;
}

export function httpError(status: number, message: string, options?: HttpErrorOptions): HttpError {
  return new HttpError(status, message, options);
}

/** 400 — 입력 오류. fields가 있으면 필드마다 문장 */
export const badRequest = (message: string, fields?: Record<string, string>) => httpError(400, message, { fields });

/** 401 — 로그인이 필요함(쿠키가 없거나 세션이 끝남) */
export const unauthorized = (message = "로그인이 필요합니다") => httpError(401, message);

/** 403 — 로그인은 했지만 권한이 없음 */
export const forbidden = (message = "권한이 없습니다") => httpError(403, message);

/** 404 — 「글을 찾을 수 없습니다」 */
export const notFound = (message: string) => httpError(404, message);

/** 409 — 이미 있음(겹치는 이메일 등) */
export const conflict = (message: string) => httpError(409, message);
