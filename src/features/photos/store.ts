import { api } from "@/api";
import { photoModel } from "@/models";
import { createResourceStore } from "@/shared/data/resourceStore";
import { defineStore } from "@/shared/data/storeContext";

/** 사진 — 앨범마다 목록(필터 { albumId }) */
export const photosStore = defineStore("photos", () => createResourceStore(api.photos, { order: photoModel.order }));

/** 이 store를 쓰는 화면을 감쌈 — app/providers.tsx가 한 번 놓음 */
export const PhotosProvider = photosStore.Provider;
