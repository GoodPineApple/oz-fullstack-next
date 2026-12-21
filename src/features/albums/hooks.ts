import type { AlbumFilter } from "@/models";
import {
  useResourceItem,
  useResourceList,
  useResourceMutations,
  type ListOptions,
} from "@/shared/data/resourceHooks";
import { albumsStore } from "./store";

/** 앨범 목록 — useAlbumList({ userId }) 면 그 사람의 앨범만(GET /albums?userId=) */
export function useAlbumList(filter?: AlbumFilter, options?: ListOptions) {
  return useResourceList(albumsStore.useStore, filter, options);
}

/** 앨범 하나 */
export function useAlbum(id: number | undefined) {
  return useResourceItem(albumsStore.useStore, id);
}

/** 앨범 만들기 · 이름 고치기 · 지우기 */
export function useAlbumMutations() {
  return useResourceMutations(albumsStore.useStore);
}
