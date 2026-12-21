import "server-only";
import { parseFields, parsePatch } from "@/shared/lib/fields";
import { json, noContent, type Handler } from "../lib/http";
import { readJson } from "../middlewares/readJson";
import type { RequireAuth } from "../middlewares/requireAuth";
import { commentModel } from "../models";
import type { CommentsService } from "../services";
import { asObject, idParam } from "./params";

/** 댓글 — 목록 · 쓰기는 글 아래(/api/posts/:id/comments), 하나 보기 · 고치기 · 지우기는 /api/comments/:id */
export interface CommentsController {
  listByPost: Handler;
  create: Handler;
  get: Handler;
  update: Handler;
  remove: Handler;
}

const POST_NOT_FOUND = "글을 찾을 수 없습니다";
const NOT_FOUND = "댓글을 찾을 수 없습니다";

export function createCommentsController({
  comments,
  requireAuth,
}: {
  comments: CommentsService;
  requireAuth: RequireAuth;
}): CommentsController {
  return {
    // GET /api/posts/:id/comments
    listByPost: async (_request, context) => json(await comments.listByPost(await idParam(context, POST_NOT_FOUND))),

    // POST /api/posts/:id/comments — { body } → 201. 글 번호는 주소에서(본문의 postId는 버림)
    create: async (request, context) => {
      const user = await requireAuth(request);
      const postId = await idParam(context, POST_NOT_FOUND);
      const input = parseFields(commentModel.fields, { ...asObject(await readJson(request)), postId });
      return json(await comments.create(user, input), { status: 201 });
    },

    get: async (_request, context) => json(await comments.get(await idParam(context, NOT_FOUND))),

    // PATCH /api/comments/:id — { body }
    update: async (request, context) => {
      const user = await requireAuth(request);
      const id = await idParam(context, NOT_FOUND);
      const patch = parsePatch(commentModel.fields, await readJson(request), commentModel.editable);
      return json(await comments.update(user, id, patch));
    },

    remove: async (request, context) => {
      const user = await requireAuth(request);
      await comments.remove(user, await idParam(context, NOT_FOUND));
      return noContent();
    },
  };
}
