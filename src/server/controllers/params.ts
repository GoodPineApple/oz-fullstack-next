import "server-only";
import { toId, ValidationError } from "@/shared/lib/fields";
import type { RouteContext } from "../lib/http";
import { notFound } from "../lib/httpError";
import type { Id } from "../models";

/**
 * 주소에서 값 꺼내기 — controllers가 같이 씁니다.
 *   idParam   /api/posts/3 의 3 — 숫자가 아니면(예 : /api/posts/abc) 없는 것과 같으니 404(수업의 findByPk(NaN) → null → 404)
 *   idQuery   /api/posts?userId=2 의 2 — 있는데 숫자가 아니면 400
 */
export async function idParam(context: RouteContext, notFoundMessage: string, name = "id"): Promise<Id> {
  const value = (await context.params)[name];
  const id = toId(typeof value === "string" ? value : undefined);
  if (id === null) throw notFound(notFoundMessage);
  return id;
}

export function idQuery(request: Request, name: string): Id | undefined {
  const value = new URL(request.url).searchParams.get(name);
  if (value === null || value === "") return undefined;
  const id = toId(value);
  if (id === null) throw new ValidationError(`${name}는 1 이상의 숫자여야 합니다.`, { [name]: `${name}는 1 이상의 숫자여야 합니다.` });
  return id;
}

/** 본문이 객체일 때만 펼침 — 주소의 값(postId · albumId)을 덮어쓸 때 */
export function asObject(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}
