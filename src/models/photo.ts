import { defineModel } from "@/shared/data/model";
import { httpsUrl, ref, text } from "@/shared/lib/fields";
import { oldestFirst } from "@/shared/lib/sort";
import type { Entity } from "./entity";

/**
 * 사진 — JSONPlaceholder의 photos처럼 앨범(albumId)에 담김.
 * 이미지 파일은 올리지 않고 주소(url)만 저장 — Vercel의 서버 디스크는 요청이 끝나면 남지 않음(docs/DECISIONS.md)
 */
export interface PhotoInput {
  albumId: number;
  title: string;
  url: string;
}

export interface Photo extends Entity, PhotoInput {}

/** GET /api/albums/:id/photos — 사진은 앨범마다 받음 */
export type PhotoFilter = Partial<Pick<Photo, "albumId">>;

export const photoModel = defineModel<Photo, PhotoInput>({
  fields: {
    albumId: ref("앨범"),
    title: text("사진 이름", 100),
    url: httpsUrl("이미지 주소"),
  },
  editable: ["title", "url"], // 다른 앨범으로 옮기지 않음
  order: oldestFirst,
});
