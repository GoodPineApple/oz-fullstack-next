import "server-only";
import { forbidden, notFound } from "../lib/httpError";
import { can, type Id, type Photo, type PhotoInput } from "../models";
import type { AlbumsRepository, PhotoPatch, PhotosRepository } from "../repositories/contracts";
import type { AuthService, SessionUser } from "./auth";

export interface PhotosService {
  /** 앨범 하나의 사진 — 없는 앨범이면 404 */
  listByAlbum(albumId: Id): Promise<Photo[]>;
  get(id: Id): Promise<Photo>;
  /** 앨범 주인만 — 없는 앨범이면 404, 남의 앨범이면 403 */
  create(user: SessionUser, input: PhotoInput): Promise<Photo>;
  update(user: SessionUser, id: Id, patch: PhotoPatch): Promise<Photo>;
  remove(user: SessionUser, id: Id): Promise<void>;
}

export function createPhotosService({
  photos,
  albums,
  auth,
}: {
  photos: PhotosRepository;
  albums: AlbumsRepository;
  auth: AuthService;
}): PhotosService {
  async function findAlbum(albumId: Id) {
    const album = await albums.get(albumId);
    if (!album) throw notFound("앨범을 찾을 수 없습니다");
    return album;
  }

  async function find(id: Id): Promise<Photo> {
    const photo = await photos.get(id);
    if (!photo) throw notFound("사진을 찾을 수 없습니다");
    return photo;
  }

  return {
    async listByAlbum(albumId) {
      await findAlbum(albumId);
      return photos.list({ albumId });
    },

    get: find,

    async create(user, input) {
      const album = await findAlbum(input.albumId);
      if (!can.addPhoto(await auth.actorOf(user), album)) throw forbidden("내 앨범에만 사진을 더할 수 있습니다");
      return photos.create({ ...input, userId: user.id }, user.id);
    },

    async update(user, id, patch) {
      const photo = await find(id);
      if (!can.updatePhoto(await auth.actorOf(user), photo)) throw forbidden("내 사진만 고칠 수 있습니다");
      const updated = await photos.update(id, patch, user.id);
      if (!updated) throw notFound("사진을 찾을 수 없습니다");
      return updated;
    },

    async remove(user, id) {
      const photo = await find(id);
      if (!can.deletePhoto(await auth.actorOf(user), photo)) throw forbidden("올린 사람이나 관리자만 지울 수 있습니다");
      await photos.remove(id);
    },
  };
}
