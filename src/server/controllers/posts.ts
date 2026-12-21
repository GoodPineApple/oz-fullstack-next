import "server-only";
import { parseFields, parsePatch } from "@/shared/lib/fields";
import { json, noContent, type Handler } from "../lib/http";
import { readJson } from "../middlewares/readJson";
import type { RequireAuth } from "../middlewares/requireAuth";
import { postModel } from "../models";
import type { PostsService } from "../services";
import { idParam, idQuery } from "./params";

/**
 * /api/posts — HTTP 일만 : 요청에서 값 꺼내기 → models 규칙으로 확인(틀리면 400 · fields) → service → { data } · 상태 코드.
 * 권한 · 캐시 · 함께 지우기는 service가 합니다.
 */
export interface PostsController {
  list: Handler;
  get: Handler;
  create: Handler;
  update: Handler;
  remove: Handler;
}

const NOT_FOUND = "글을 찾을 수 없습니다";

export function createPostsController({ posts, requireAuth }: { posts: PostsService; requireAuth: RequireAuth }): PostsController {
  return {
    // GET /api/posts?userId=
    list: async (request) => json(await posts.list({ userId: idQuery(request, "userId") })),

    // GET /api/posts/:id
    get: async (_request, context) => json(await posts.get(await idParam(context, NOT_FOUND))),

    // POST /api/posts — { title, body } → 201
    create: async (request) => {
      const user = await requireAuth(request);
      const input = parseFields(postModel.fields, await readJson(request));
      return json(await posts.create(user, input), { status: 201 });
    },

    // PATCH /api/posts/:id — { title?, body? }
    update: async (request, context) => {
      const user = await requireAuth(request);
      const id = await idParam(context, NOT_FOUND);
      const patch = parsePatch(postModel.fields, await readJson(request), postModel.editable);
      return json(await posts.update(user, id, patch));
    },

    // DELETE /api/posts/:id → 204
    remove: async (request, context) => {
      const user = await requireAuth(request);
      await posts.remove(user, await idParam(context, NOT_FOUND));
      return noContent();
    },
  };
}
