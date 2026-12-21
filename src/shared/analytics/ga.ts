import { sendGAEvent } from "@next/third-parties/google";
import { env } from "@/shared/config/currentEnv";

/**
 * Google Analytics(GA4) — 태그는 app/layout.tsx의 <GoogleAnalytics gaId>(Next.js 문서의 @next/third-parties)가 붙입니다.
 * 측정 ID(NEXT_PUBLIC_GA_ID)가 없으면 태그를 그리지 않고, 여기 함수도 아무 일도 하지 않습니다(화면 맨 위 알림에 키 이름이 보임).
 *
 * 페이지 조회(page_view)는 직접 보내지 않습니다. 첫 화면은 태그의 config가 보내고, 주소가 바뀔 때는
 * GA 향상된 측정의 「Page changes based on browser history events」가 셉니다 — Next.js 문서 :
 * 「Google Analytics automatically tracks pageviews when the browser history state changes.」 직접 보내면 두 번 세어집니다.
 */

/** 켜져 있는지 */
export function isAnalyticsOn(): boolean {
  return env.analytics !== null;
}

/**
 * 이벤트 하나 보내기 — 이름은 GA 추천 이벤트(login · sign_up …)나 내가 정한 이름.
 * 이메일 · 이름처럼 사람을 알아볼 수 있는 값은 넣지 않습니다.
 */
export function trackEvent(name: string, params: Readonly<Record<string, unknown>> = {}): void {
  if (!isAnalyticsOn() || typeof window === "undefined") return;
  sendGAEvent("event", name, params);
}
