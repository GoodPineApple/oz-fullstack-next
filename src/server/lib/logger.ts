import "server-only";

/**
 * 로그 — 새 패키지 없이 console로 찍습니다.
 *   개발 : 사람이 읽는 한 줄 + 오류면 스택
 *   운영 : 한 줄에 JSON 하나(Vercel의 Logs 화면 · 로그 모으는 서비스가 읽기 좋게)
 *   테스트 : 찍지 않음
 * 비밀번호 · 토큰 · 쿠키 · 환경 변수 값은 넣지 않습니다.
 */
export type LogMeta = Readonly<Record<string, unknown>>;

export interface Logger {
  info(message: string, meta?: LogMeta): void;
  warn(message: string, meta?: LogMeta): void;
  error(message: string, error?: unknown, meta?: LogMeta): void;
}

export type LogFormat = "pretty" | "json" | "silent";

function describe(error: unknown): { message: string; stack?: string } {
  if (error instanceof Error) return { message: error.message, stack: error.stack };
  return { message: String(error) };
}

export function createLogger(format: LogFormat): Logger {
  if (format === "silent") return { info() {}, warn() {}, error() {} };

  if (format === "json") {
    const write = (level: string, message: string, meta?: LogMeta, error?: unknown) => {
      const line = { level, time: new Date().toISOString(), message, ...meta, ...(error === undefined ? {} : { error: describe(error) }) };
      (level === "info" ? console.log : console.error)(JSON.stringify(line));
    };
    return {
      info: (message, meta) => write("info", message, meta),
      warn: (message, meta) => write("warn", message, meta),
      error: (message, error, meta) => write("error", message, meta, error),
    };
  }

  const suffix = (meta?: LogMeta) => (meta && Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : "");
  return {
    info: (message, meta) => console.log(`${message}${suffix(meta)}`),
    warn: (message, meta) => console.warn(`[주의] ${message}${suffix(meta)}`),
    error: (message, error, meta) => {
      console.error(`[오류] ${message}${suffix(meta)}`);
      if (error !== undefined) console.error(describe(error).stack ?? describe(error).message);
    },
  };
}
