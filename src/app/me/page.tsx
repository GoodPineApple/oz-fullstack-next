import type { Metadata } from "next";
import { MyScreen } from "./_components/MyScreen";

export const metadata: Metadata = { title: "내 공간" };

// 가드(RequireAuth)가 브라우저에서 화면을 그리므로 서버는 이 화면을 미리 그리지 않음 — 즉시 이동 검사에서 뺌(Next.js 문서 instant)
export const instant = false;

/** /me — 내 글 · 내 앨범 */
export default function MyPage() {
  return <MyScreen />;
}
