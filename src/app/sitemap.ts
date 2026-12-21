import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { pageData } from "@/server/pages";
import { env } from "@/shared/config/currentEnv";
import { paths } from "@/shared/config/paths";

/** /sitemap.xml — 검색 엔진에 알릴 주소 : 목록 셋 + 글 · 앨범 · 사람 하나하나 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { posts, albums, users } = await readAll();
  const url = (path: string) => `${env.siteUrl}${path}`;
  return [
    { url: url(paths.home()), changeFrequency: "daily", priority: 1 },
    { url: url(paths.albums()), changeFrequency: "daily" },
    { url: url(paths.users()), changeFrequency: "weekly" },
    ...posts.map((post) => ({ url: url(paths.post(post.id)), lastModified: post.updatedAt })),
    ...albums.map((album) => ({ url: url(paths.album(album.id)), lastModified: album.updatedAt })),
    ...users.map((user) => ({ url: url(paths.user(user.id)) })),
  ];
}

/** 한 시간마다 새로 읽음 — 빌드할 때 한 번 만들고, 그 뒤 요청이 오면 한 시간이 지났을 때 다시(Next.js의 use cache) */
async function readAll() {
  "use cache";
  cacheLife("hours");
  return pageData.all();
}
