import type { Metadata } from "next";
import { NewPostScreen } from "./_components/NewPostScreen";

export const metadata: Metadata = { title: "새 글" };

// 가드(RequireAuth)가 브라우저에서 화면을 그리므로 서버는 이 화면을 미리 그리지 않음 — 즉시 이동 검사에서 뺌(Next.js 문서 instant)
export const instant = false;

/** /me/posts/new */
export default function NewPostPage() {
  return <NewPostScreen />;
}
