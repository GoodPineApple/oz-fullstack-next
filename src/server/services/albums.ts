import "server-only";
import { forbidden, notFound } from "../lib/httpError";
import { can, type Album, type AlbumFilter, type AlbumInput, type Id } from "../models";
import type { AlbumPatch, AlbumsRepository, PhotosRepository } from "../repositories/contracts";
import type { AuthService, SessionUser } from "./auth";

export interface AlbumsService {
  list(filter?: AlbumFilter): Promise<Album[]>;
  get(id: Id): Promise<Album>;
  create(user: SessionUser, input: AlbumInput): Promise<Album>;
  update(user: SessionUser, id: Id, patch: AlbumPatch): Promise<Album>;
  /** 앨범을 지우면 사진도 함께 */
  remove(user: SessionUser, id: Id): Promise<void>;
}

export function createAlbumsService({
  albums,
  photos,
  auth,
}: {
  albums: AlbumsRepository;
  photos: PhotosRepository;
  auth: AuthService;
}): AlbumsService {
  async function find(id: Id): Promise<Album> {
    const album = await albums.get(id);
    if (!album) throw notFound("앨범을 찾을 수 없습니다");
    return album;
  }

  return {
    list: (filter = {}) => albums.list(filter),
    get: find,

    create: (user, input) => albums.create({ ...input, userId: user.id }, user.id),

    async update(user, id, patch) {
      const album = await find(id);
      if (!can.updateAlbum(await auth.actorOf(user), album)) throw forbidden("내 앨범만 고칠 수 있습니다");
      const updated = await albums.update(id, patch, user.id);
      if (!updated) throw notFound("앨범을 찾을 수 없습니다");
      return updated;
    },

    async remove(user, id) {
      const album = await find(id);
      if (!can.deleteAlbum(await auth.actorOf(user), album)) throw forbidden("만든 사람이나 관리자만 지울 수 있습니다");
      // 사진 먼저 — MySQL은 표의 ON DELETE CASCADE도 받쳐 줌
      await photos.removeByAlbum(id);
      await albums.remove(id);
    },
  };
}
