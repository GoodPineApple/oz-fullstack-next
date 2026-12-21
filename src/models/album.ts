import { defineModel } from "@/shared/data/model";
import { text } from "@/shared/lib/fields";
import { newestFirst } from "@/shared/lib/sort";
import type { Entity } from "./entity";

/** 앨범 — JSONPlaceholder의 albums(userId · id · title) */
export interface AlbumInput {
  title: string;
}

export interface Album extends Entity, AlbumInput {}

/** GET /api/albums?userId= */
export type AlbumFilter = Partial<Pick<Album, "userId">>;

export const albumModel = defineModel<Album, AlbumInput>({
  fields: {
    title: text("앨범 이름", 100),
  },
  editable: ["title"],
  order: newestFirst,
});
