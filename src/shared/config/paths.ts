/**
 * 주소 한 곳 — 링크(href)는 모두 여기서 만듭니다. 폴더(src/app/…)가 주소이므로, 주소를 바꿀 때는 폴더 이름과 여기를 함께 고칩니다.
 * API 주소(/api/…)는 화면 코드가 직접 쓰지 않습니다 — src/api/http가 부름.
 */
export const paths = {
  home: () => "/",
  post: (id: number) => `/posts/${id}`,
  albums: () => "/albums",
  album: (id: number) => `/albums/${id}`,
  users: () => "/users",
  user: (id: number) => `/users/${id}`,
  login: (next?: string) => (next ? `/login?next=${encodeURIComponent(next)}` : "/login"),
  signup: () => "/signup",

  // 로그인해야 열림(src/proxy.ts가 로그인 화면으로 보냄 · app/me/layout.tsx)
  me: () => "/me",
  newPost: () => "/me/posts/new",
  editPost: (id: number) => `/me/posts/${id}/edit`,

  // API 문서(Swagger UI)
  apiDocs: () => "/docs",

  // 개발할 때만(npm run dev) — 화면 부품 모음
  uiGallery: () => "/dev/ui",
} as const;

/**
 * 로그인한 뒤 돌아갈 주소 — /login?next=… 의 next가 이 사이트의 주소(/로 시작, //는 아님)일 때만, 아니면 /me.
 * 다른 사이트 주소를 넣은 링크로 로그인 뒤 엉뚱한 곳에 보내지 않게 합니다.
 */
export function nextPathFrom(search: string): string {
  const next = new URLSearchParams(search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//") ? next : paths.me();
}
