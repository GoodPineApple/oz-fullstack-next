import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { pageData } from "@/server/pages";
import { OPEN_GRAPH_DEFAULTS } from "@/shared/config/app";
import { paths } from "@/shared/config/paths";
import { DynamicMarker } from "@/app/_components/DynamicMarker";
import { Spinner } from "@/shared/ui";
import { AlbumScreen } from "./_components/AlbumScreen";

/** 검색 결과 · 공유 미리보기 — 앨범 이름 · 주인 · 사진 수, 첫 사진을 미리보기 그림으로 */
export async function generateMetadata({ params }: PageProps<"/albums/[id]">): Promise<Metadata> {
  // 요청 때 읽음 — 데이터 읽기(캐시의 만료 시각 확인 같은 Date.now())가 미리 그리기(prerender) 중에 돌지 않게(Next.js 문서 Migrating to Cache Components)
  await connection();
  const { id } = await params;
  const found = await pageData.album(id);
  if (!found) return { title: "앨범" };
  const { album, owner, photos } = found;
  const description = `${owner ? `${owner.name}의 앨범 · ` : ""}사진 ${photos.length}장`;
  return {
    title: album.title,
    description,
    alternates: { canonical: paths.album(album.id) },
    openGraph: {
      ...OPEN_GRAPH_DEFAULTS,
      title: album.title,
      description,
      images: photos.length > 0 ? [{ url: photos[0].url, alt: photos[0].title }] : undefined,
    },
  };
}

/** /albums/[id] — 앨범 하나와 사진 */
export default function AlbumPage() {
  return (
    <>
      <Suspense fallback={<Spinner />}>
        <AlbumScreen />
      </Suspense>
      <DynamicMarker />
    </>
  );
}
