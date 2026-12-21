/** 사이트 이름 · 소개 — 머리말 · 브라우저 탭 · 검색 결과 · 공유 미리보기(app/layout.tsx의 metadata) */
export const SITE_NAME = "오즈 풀스택";
export const SITE_DESCRIPTION = "사람 · 글 · 댓글 · 앨범 · 사진을 다루는 Next.js 풀스택 시작 코드 — 화면과 API(Route Handlers)가 한 앱에";

/**
 * 공유 미리보기(Open Graph)의 공통 값 — 페이지가 openGraph를 정하면 레이아웃의 openGraph를 통째로 덮으므로
 * 페이지에서도 펼쳐 넣습니다 : openGraph: { ...OPEN_GRAPH_DEFAULTS, title, … }
 */
export const OPEN_GRAPH_DEFAULTS = { siteName: SITE_NAME, locale: "ko_KR" } as const;

/**
 * 로그인 쿠키 이름 — 서버(src/server/lib/cookies.ts)가 넣고 읽고, src/proxy.ts는 있는지만 봄.
 * 쿠키는 포트를 가리지 않아(localhost:3000 · 3201이 같은 쿠키를 봄) 다른 앱과 겹치지 않는 이름으로
 */
export const SESSION_COOKIE = "oz_fullstack_next_session";
