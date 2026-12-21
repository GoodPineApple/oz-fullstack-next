/** 불러오기의 상태 — 모든 store가 같은 이름을 씁니다 */
export type Status = "idle" | "loading" | "success" | "error";

/** 불러오는 값 하나 — 데이터 · 상태 · 오류 문장 */
export interface Loadable<T> {
  readonly data: T;
  readonly status: Status;
  readonly error: string | null;
}

export const loadable = {
  idle: <T>(data: T): Loadable<T> => ({ data, status: "idle", error: null }),
  /** 받는 동안에도 전 데이터는 그대로 — 목록이 깜빡이지 않음 */
  loading: <T>(previous: Loadable<T>): Loadable<T> => ({ ...previous, status: "loading", error: null }),
  success: <T>(data: T): Loadable<T> => ({ data, status: "success", error: null }),
  failure: <T>(previous: Loadable<T>, error: string): Loadable<T> => ({ ...previous, status: "error", error }),
};

/** 아직 받지 않았거나 받는 중 */
export function isPending(state: Loadable<unknown>): boolean {
  return state.status === "idle" || state.status === "loading";
}
