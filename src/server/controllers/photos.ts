import "server-only";
import { parseFields, parsePatch } from "@/shared/lib/fields";
import { json, noContent, type Handler } from "../lib/http";
import { readJson } from "../middlewares/readJson";
import type { RequireAuth } from "../middlewares/requireAuth";
import { photoModel } from "../models";
import type { PhotosService } from "../services";
import { asObject, idParam } from "./params";

/** 사진 — 목록 · 더하기는 앨범 아래(/api/albums/:id/photos), 하나 보기 · 고치기 · 지우기는 /api/photos/:id. 파일은 받지 않고 주소(url)만 */
export interface PhotosController {
  listByAlbum: Handler;
  create: Handler;
  get: Handler;
  update: Handler;
  remove: Handler;
}

const ALBUM_NOT_FOUND = "앨범을 찾을 수 없습니다";
const NOT_FOUND = "사진을 찾을 수 없습니다";

export function createPhotosController({ photos, requireAuth }: { photos: PhotosService; requireAuth: RequireAuth }): PhotosController {
  return {
    listByAlbum: async (_request, context) => json(await photos.listByAlbum(await idParam(context, ALBUM_NOT_FOUND))),

    // POST /api/albums/:id/photos — { title, url } → 201. 앨범 번호는 주소에서
    create: async (request, context) => {
      const user = await requireAuth(request);
      const albumId = await idParam(context, ALBUM_NOT_FOUND);
      const input = parseFields(photoModel.fields, { ...asObject(await readJson(request)), albumId });
      return json(await photos.create(user, input), { status: 201 });
    },

    get: async (_request, context) => json(await photos.get(await idParam(context, NOT_FOUND))),

    update: async (request, context) => {
      const user = await requireAuth(request);
      const id = await idParam(context, NOT_FOUND);
      const patch = parsePatch(photoModel.fields, await readJson(request), photoModel.editable);
      return json(await photos.update(user, id, patch));
    },

    remove: async (request, context) => {
      const user = await requireAuth(request);
      await photos.remove(user, await idParam(context, NOT_FOUND));
      return noContent();
    },
  };
}
