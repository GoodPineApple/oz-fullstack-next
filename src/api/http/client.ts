import type { FieldErrors } from "@/shared/lib/fields";
import { ApiError, codeFromStatus } from "../errors";

/**
 * 서버(/api — src/app/api의 Route Handlers)를 부르는 fetch 하나.
 *   - 같은 출처라 로그인 쿠키(httpOnly)가 저절로 붙음 — 화면 코드는 토큰을 보지도 만지지도 않음
 *   - 성공 응답 { data } → data, 실패 응답 { error: { message, fields? } } → ApiError(서버의 문장 그대로)
 *   - 로그인이 필요한 요청이 401이면 onUnauthorized로 알림 — 다른 탭에서 로그아웃했거나 세션이 끝났을 때 화면을 맞춤
 */
export interface HttpClient {
  request<T>(method: "GET" | "POST" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<T>;
  /** 401을 받을 때마다 listener를 부름 — 돌려받은 함수로 끝 */
  onUnauthorized(listener: () => void): () => void;
}

interface ErrorBody {
  error?: { message?: unknown; fields?: unknown };
}

export function createHttpClient(base = "/api"): HttpClient {
  const unauthorizedListeners = new Set<() => void>();

  async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
    let response: Response;
    try {
      response = await fetch(`${base}${path}`, {
        method,
        credentials: "same-origin",
        headers: body === undefined ? undefined : { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new ApiError("unavailable", "서버에 닿지 못했습니다. 인터넷 연결을 확인해 주세요.");
    }

    if (response.status === 204) return undefined as T; // 본문 없는 성공(지우기 · 로그아웃)
    const json: unknown = await response.json().catch(() => null);

    if (!response.ok) {
      if (response.status === 401) for (const listener of unauthorizedListeners) listener();
      const error = (json as ErrorBody | null)?.error;
      const message = typeof error?.message === "string" ? error.message : `요청이 실패했습니다(${response.status}).`;
      const fields = typeof error?.fields === "object" && error.fields !== null ? (error.fields as FieldErrors) : {};
      throw new ApiError(codeFromStatus(response.status), message, response.status, fields);
    }
    return (json as { data: T }).data;
  }

  return {
    request,
    onUnauthorized(listener) {
      unauthorizedListeners.add(listener);
      return () => unauthorizedListeners.delete(listener);
    },
  };
}

/** 주소 뒤 물음표 부분 — 값이 있는 필드만(예 : { userId: 2 } → "?userId=2") */
export function queryString(filter: object | undefined): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filter ?? {})) {
    if (value !== undefined && value !== null) params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : "";
}
