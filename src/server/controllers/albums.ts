import "server-only";
import { parseFields, parsePatch } from "@/shared/lib/fields";
import { json, noContent, type Handler } from "../lib/http";
import { readJson } from "../middlewares/readJson";
import type { RequireAuth } from "../middlewares/requireAuth";
import { albumModel } from "../models";
import type { AlbumsService } from "../services";
import { idParam, idQuery } from "./params";

/** /api/albums */
export interface AlbumsController {
  list: Handler;
  get: Handler;
  create: Handler;
  update: Handler;
  remove: Handler;
}

const NOT_FOUND = "앨범을 찾을 수 없습니다";

export function createAlbumsController({ albums, requireAuth }: { albums: AlbumsService; requireAuth: RequireAuth }): AlbumsController {
  return {
    list: async (request) => json(await albums.list({ userId: idQuery(request, "userId") })),
    get: async (_request, context) => json(await albums.get(await idParam(context, NOT_FOUND))),

    create: async (request) => {
      const user = await requireAuth(request);
      const input = parseFields(albumModel.fields, await readJson(request));
      return json(await albums.create(user, input), { status: 201 });
    },

    update: async (request, context) => {
      const user = await requireAuth(request);
      const id = await idParam(context, NOT_FOUND);
      const patch = parsePatch(albumModel.fields, await readJson(request), albumModel.editable);
      return json(await albums.update(user, id, patch));
    },

    remove: async (request, context) => {
      const user = await requireAuth(request);
      await albums.remove(user, await idParam(context, NOT_FOUND));
      return noContent();
    },
  };
}
