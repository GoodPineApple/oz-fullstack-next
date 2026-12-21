import { useResourceList, useResourceMutations } from "@/shared/data/resourceHooks";
import { photosStore } from "./store";

/** 앨범 하나의 사진(GET /albums/:id/photos) */
export function usePhotoList(albumId: number | undefined) {
  return useResourceList(photosStore.useStore, { albumId }, { enabled: Boolean(albumId) });
}

/** 사진 더하기 · 지우기 */
export function usePhotoMutations() {
  return useResourceMutations(photosStore.useStore);
}
