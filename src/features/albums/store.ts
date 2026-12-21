import { api } from "@/api";
import { albumModel } from "@/models";
import { createResourceStore } from "@/shared/data/resourceStore";
import { defineStore } from "@/shared/data/storeContext";

/** 앨범 — 목록(필터마다) · 하나 보기 · 만들기 · 이름 고치기 · 지우기 */
export const albumsStore = defineStore("albums", () => createResourceStore(api.albums, { order: albumModel.order }));

/** 이 store를 쓰는 화면을 감쌈 — app/providers.tsx가 한 번 놓음 */
export const AlbumsProvider = albumsStore.Provider;
