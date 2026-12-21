import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { pageData } from "@/server/pages";
import { OPEN_GRAPH_DEFAULTS } from "@/shared/config/app";
import { paths } from "@/shared/config/paths";
import { summarize } from "@/shared/lib/format";
import { DynamicMarker } from "@/app/_components/DynamicMarker";
import { Spinner } from "@/shared/ui";
import { PostScreen } from "./_components/PostScreen";

/** 검색 결과 · 공유 미리보기 — 서버가 services로 글을 읽어 제목 · 요약을 넣음(본문 화면은 브라우저가 /api로 받음) */
export async function generateMetadata({ params }: PageProps<"/posts/[id]">): Promise<Metadata> {
  // 요청 때 읽음 — 데이터 읽기(캐시의 만료 시각 확인 같은 Date.now())가 미리 그리기(prerender) 중에 돌지 않게(Next.js 문서 Migrating to Cache Components)
  await connection();
  const { id } = await params;
  const post = await pageData.post(id);
  if (!post) return { title: "글" };
  const description = summarize(post.body);
  return {
    title: post.title,
    description,
    alternates: { canonical: paths.post(post.id) },
    openGraph: { ...OPEN_GRAPH_DEFAULTS, type: "article", title: post.title, description, publishedTime: post.createdAt },
  };
}

/** /posts/[id] — 글 하나와 댓글 */
export default function PostPage() {
  // 화면이 주소의 id(useParams)를 읽으므로 Suspense 안에 — 그동안 보일 것이 fallback
  return (
    <>
      <Suspense fallback={<Spinner />}>
        <PostScreen />
      </Suspense>
      <DynamicMarker />
    </>
  );
}
