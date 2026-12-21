// 방문 통계(Google Analytics 4) — 화면 · 상태 도구 없이 도는 함수(브라우저에서만 보냄)
//   태그 : app/layout.tsx의 <GoogleAnalytics gaId>      이벤트 : trackEvent("sign_up", { method: "email" })
export { isAnalyticsOn, trackEvent } from "./ga";
