import type { Identified, ReadRepository, Repository } from "@/shared/data/repository";
import { ApiError } from "../errors";
import { queryString, type HttpClient } from "./client";

/**
 * 서버의 주소 한 묶음을 Repository 계약으로 — JSONPlaceholder처럼
 *   list(filter) GET /글들?필터 · get(id) GET /글들/:id · create POST /글들 · update PATCH /글들/:id · remove DELETE /글들/:id
 * 딸린 데이터(댓글 · 사진)는 목록 · 만들기 주소가 부모 아래라(/posts/:id/comments) listUrl · createRequest로 바꿉니다.
 */
export interface HttpResourceDef<Input, F> {
  /** 하나 보기 · 고치기 · 지우기의 주소 앞부분 — 예 : "/posts" */
  path: string;
  /** 목록 주소 — 없으면 path + 필터(?userId=…) */
  listUrl?: (filter: F | undefined) => string;
  /** 만들기 주소와 본문 — 없으면 POST path, 입력값 그대로 */
  createRequest?: (input: Input) => { url: string; body: unknown };
}

/** 읽기만 — 사람 */
export function createHttpReadRepository<T extends Identified, F extends object>(
  client: HttpClient,
  def: Pick<HttpResourceDef<never, F>, "path" | "listUrl">,
): ReadRepository<T, F> {
  return {
    list: (filter) => client.request<T[]>("GET", def.listUrl ? def.listUrl(filter) : `${def.path}${queryString(filter)}`),
    // 계약은 「없으면 null」 — 서버의 404를 null로
    get: async (id) => {
      try {
        return await client.request<T>("GET", `${def.path}/${id}`);
      } catch (error) {
        if (error instanceof ApiError && error.code === "not-found") return null;
        throw error;
      }
    },
  };
}

/** 읽고 쓰기 — 글 · 댓글 · 앨범 · 사진 */
export function createHttpRepository<T extends Identified, Input, F extends object>(
  client: HttpClient,
  def: HttpResourceDef<Input, F>,
): Repository<T, Input, F> {
  return {
    ...createHttpReadRepository<T, F>(client, def),
    create: (input) => {
      const { url, body } = def.createRequest ? def.createRequest(input) : { url: def.path, body: input };
      return client.request<T>("POST", url, body);
    },
    update: (id, patch) => client.request<T>("PATCH", `${def.path}/${id}`, patch),
    remove: (id) => client.request<void>("DELETE", `${def.path}/${id}`),
  };
}

/** 부모 번호가 없는 목록 요청 — 예 : 글 번호 없이 댓글 목록 */
export function missingParent(label: string): never {
  throw new ApiError("invalid-argument", `${label} 번호가 필요합니다.`);
}
