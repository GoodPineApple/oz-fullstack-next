import type { Metadata } from "next";
import { RequireAuth } from "@/app/_components/RequireAuth";

// 내 공간은 검색 결과에 넣지 않음(robots.ts도 /me를 막음)
export const metadata: Metadata = { robots: { index: false, follow: false } };

/** /me 아래는 로그인해야 열림 — 로그인하지 않았으면 /login?next=… */
export default function MeLayout({ children }: LayoutProps<"/me">) {
  return <RequireAuth>{children}</RequireAuth>;
}
