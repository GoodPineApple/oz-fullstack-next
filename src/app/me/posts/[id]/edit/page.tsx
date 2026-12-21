import type { Metadata } from "next";
import { Suspense } from "react";
import { Spinner } from "@/shared/ui";
import { EditPostScreen } from "./_components/EditPostScreen";

export const metadata: Metadata = { title: "글 고치기" };

// 가드(RequireAuth)가 브라우저에서 화면을 그리므로 서버는 이 화면을 미리 그리지 않음 — 즉시 이동 검사에서 뺌(Next.js 문서 instant)
export const instant = false;

/** /me/posts/[id]/edit — 고치기 · 지우기 */
export default function EditPostPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <EditPostScreen />
    </Suspense>
  );
}
