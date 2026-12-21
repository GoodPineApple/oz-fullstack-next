import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { pageData } from "@/server/pages";
import { OPEN_GRAPH_DEFAULTS } from "@/shared/config/app";
import { paths } from "@/shared/config/paths";
import { DynamicMarker } from "@/app/_components/DynamicMarker";
import { Spinner } from "@/shared/ui";
import { UserScreen } from "./_components/UserScreen";

/** 검색 결과 · 공유 미리보기 — 이름 · 아이디 · 글과 앨범 수 */
export async function generateMetadata({ params }: PageProps<"/users/[id]">): Promise<Metadata> {
  // 요청 때 읽음 — 데이터 읽기(캐시의 만료 시각 확인 같은 Date.now())가 미리 그리기(prerender) 중에 돌지 않게(Next.js 문서 Migrating to Cache Components)
  await connection();
  const { id } = await params;
  const found = await pageData.user(id);
  if (!found) return { title: "사람" };
  const { user, postCount, albumCount } = found;
  const description = `@${user.username} · 글 ${postCount} · 앨범 ${albumCount}`;
  return {
    title: user.name,
    description,
    alternates: { canonical: paths.user(user.id) },
    openGraph: { ...OPEN_GRAPH_DEFAULTS, type: "profile", title: user.name, description, username: user.username },
  };
}

/** /users/[id] — 한 사람의 글과 앨범 */
export default function UserPage() {
  return (
    <>
      <Suspense fallback={<Spinner />}>
        <UserScreen />
      </Suspense>
      <DynamicMarker />
    </>
  );
}
