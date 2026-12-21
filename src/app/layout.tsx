import type { Metadata } from "next";
import { GoogleAnalytics } from "@next/third-parties/google";
import { serverNotice } from "@/server/pages";
import { OPEN_GRAPH_DEFAULTS, SITE_DESCRIPTION, SITE_NAME } from "@/shared/config/app";
import { env } from "@/shared/config/currentEnv";
import { EnvNotice } from "./_components/EnvNotice";
import { SiteHeader } from "./_components/SiteHeader";
import { Providers } from "./providers";
import "./globals.css";

/** 모든 페이지의 기본 메타데이터 — 페이지마다 title만 정하면 「제목 | 오즈 풀스택」이 됨 */
export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  openGraph: { ...OPEN_GRAPH_DEFAULTS, type: "website" },
};

/** 모든 페이지의 틀 — 비어 있는 환경 변수 알림 · 머리말 · 본문, 측정 ID가 있으면 Google Analytics 태그 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  // 서버의 빈 키(이름만)는 서버 파일인 여기서 읽어 알림 부품에 넘김 — 브라우저 코드는 서버 설정을 import하지 않음
  const server = serverNotice();
  return (
    <html lang="ko">
      <body className="min-h-screen antialiased">
        <Providers>
          <EnvNotice missing={[...server.missing, ...env.missing]} production={server.production} demoAccounts={server.demoAccounts} />
          <SiteHeader />
          <main className="mx-auto max-w-4xl px-4 py-8">{children}</main>
        </Providers>
      </body>
      {/* Next.js 문서(Third Party Libraries)대로 루트 레이아웃에 한 번 — 페이지 조회는 GA가 셈(shared/analytics/ga.ts) */}
      {env.analytics && <GoogleAnalytics gaId={env.analytics.measurementId} />}
    </html>
  );
}
