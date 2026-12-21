# 짜임

이 저장소가 어떻게 짜여 있는지 — 층 · 요청 하나의 길 · 조립과 모드 · 인증 · 권한 · 캐시 · 오류 · 환경 변수 · 서버와 브라우저의 경계. 왜 그렇게 골랐는지는 `docs/DECISIONS.md`.

## 1. 한눈에

```
브라우저                                    서버(같은 Next.js 앱 — Vercel Functions · Node.js)
┌───────────────────────────────┐          ┌──────────────────────────────────────────────────────────┐
│ _components(화면, "use client") │          │ app/api/**/route.ts  ← 고르기만                            │
│   → features(훅 · store)        │  fetch   │   → server/handle.ts  준비 확인 · 같은 출처 · 요청 제한 · 오류  │
│   → api(http) ─────────────────┼─ /api ──▶│   → controllers → services → repositories → models        │
│                                │  쿠키    │                         │            │                    │
└───────────────────────────────┘          │                 infra(ports) ─ Redis    sequelize ─ MySQL    │
                                           │                 memory(개발)            memory(개발)          │
 page · layout(서버) → generateMetadata ───▶│ server/pages.ts → services(같은 프로세스, /api를 거치지 않음)   │
                                           └──────────────────────────────────────────────────────────┘
```

- 화면 본문은 브라우저가 그리고(CSR), 데이터는 같은 주소의 `/api`로 받습니다. 서버에서 그리는 것은 메타데이터 · sitemap · robots뿐입니다.
- 서버 코드는 모두 `src/server`에 있고, 파일마다 첫 줄이 `import "server-only";`입니다 — 브라우저 파일이 실수로 import하면 Next.js 빌드가 멈춥니다. 그 전에 `npm run check:layers`가 `파일:줄`로 알려 줍니다.

## 2. 층

**화면 쪽** — app → 화면(`_components`) → features → api → models → shared. 위 층만 아래 층을 씁니다(표는 AGENTS.md 2장).

**서버 쪽** — 수업의 Express 서버와 같은 이름 · 같은 할 일입니다.

| 층 | 하는 일 | 하지 않는 일 |
|---|---|---|
| route.ts | 주소 · 메서드에 controller 하나를 고름 | 그 밖의 모든 일 |
| controllers | 요청에서 값 꺼내기(주소 · 쿼리 · 본문 · 쿠키) · 입력 확인(models 규칙) · service 부르기 · `{ data }` · 상태 코드 | 권한 · 캐시 · 저장소 · Sequelize를 모름 |
| services | 규칙 — 권한(403) · 캐시 · 함께 지우기 · 로그인 · 세션 | HTTP · Next.js · Sequelize를 모름(계약만 앎) |
| repositories | 저장 — 계약(`contracts.ts`)과 구현 둘(`sequelize/` · `memory/`) | 규칙 |
| models | 데이터 모양 · 입력 규칙 · 권한 규칙(`src/models`, 화면과 같이 씀) · 서버 쪽 저장 행 · Sequelize 모델 정의(`src/server/models`) | |

옆 폴더 : `middlewares`(requireAuth · 요청 제한 · readJson · sameOrigin · availability · errorHandler · notFound · requestLog) · `infra`(연결과 포트) · `lib`(httpError · logger · password · token · cookies · http) · `config`(환경 변수) · `db/seed`(예시 데이터) · `docs/openapi.json`.

controllers는 표준 `Request`를 받아 표준 `Response`를 돌려줍니다. Next.js를 import하지 않으므로 `node --test`가 서버를 켜지 않고 그대로 부릅니다(`test/support/app.ts`).

## 3. 요청 하나 — `PATCH /api/posts/3`

```ts
// src/app/api/posts/[id]/route.ts
export const PATCH = handle((c) => c.posts.update);
```

`handle`(`src/server/handle.ts`)이 Express의 `app.use(…)` 차례를 함수 하나로 합니다.

1. **요청 정보** — 주소 · Origin · IP를 맨 앞에서 읽음(try 밖 — `next build`가 GET 주소를 미리 그려 보는 중이면 Next.js가 여기서 멈추고 「요청마다 도는 주소」로 정하는데, 그 신호를 아래 catch가 삼키지 않게)
2. **첫 요청이면** 환경 변수 알림을 서버 로그에(키 이름만)
3. **준비 확인** — 운영인데 키가 비었으면 503 + `missing`(`middlewares/availability.ts`)
4. **조립** — `appContainer()`(처음 한 번)
5. **같은 출처 확인** — GET · HEAD · OPTIONS가 아닌데 Origin의 호스트가 이 요청을 받은 호스트(`X-Forwarded-Host`, 없으면 `Host`)와 다르거나 `Sec-Fetch-Site: cross-site`면 403(`middlewares/sameOrigin.ts`)
6. **요청 제한** — 같은 IP에서 60초에 300번(`API_LIMIT`), 넘으면 429 + `Retry-After`
7. **controller** — `requireAuth` → 주소의 id(숫자가 아니면 404) → `readJson`(32kb 넘으면 413 · JSON이 아니면 415 · 깨지면 400) → `parsePatch`(models 규칙, 틀리면 400 · fields) → `posts.update(user, id, patch)`
8. **service** — 글을 읽고(없으면 404) → `can.updatePost(actor, post)`(아니면 403) → 저장소 → 캐시 지우기(`posts:3` · `posts:list`)
9. **오류 처리** — 어디서 던진 오류든 `toErrorResponse`(`middlewares/errorHandler.ts`)가 `{ error: { message } }`로
10. **요청 로그** — 운영에서만 한 줄(JSON). 개발은 `next dev`가 이미 찍음

없는 `/api` 주소는 `src/app/api/[[...path]]/route.ts`가 받아 404 「없는 주소입니다」. route.ts에 없는 메서드는 Next.js가 405로 답합니다.

## 4. 조립과 모드

`src/server/container.ts`가 구현을 고르는 유일한 곳입니다.

| 무엇 | 고르는 기준 | 구현 |
|---|---|---|
| 저장소 | DB 묶음(`DB_…` 여섯)이 모두 있으면 | `repositories/sequelize`(MySQL) — 없으면 `repositories/memory`(예시 데이터) |
| 세션 저장소 · 요청 제한 | `REDIS_URL`이 있으면 | `infra/redis.ts` — 없으면 `infra/memory.ts` |
| 캐시 | `CACHE_TTL_SECONDS=0`이면 끔, 아니면 위와 같이 | `createNoCache` · Redis · memory |
| 토큰 서명 | `JWT_SECRET` | 없으면(개발) 켤 때마다 새 임시 값 |
| 쿠키 | 운영인지 | 운영에서만 `Secure` |

```
createContainer(env)
  repositories(sequelize | memory)
    → services(repositories, sessions, cache, tokens)
      → requireAuth(services.auth, cookie) · rateLimits(limiter)
        → controllers(services, requireAuth, cookie, rateLimits)
```

- **운영에서는 memory로 켜지지 않음** — `env.ready`가 false(운영인데 키가 빔)면 `createContainer`가 조립하지 않고, 그 전에 `handle`의 준비 확인이 503을 돌려줍니다. 서버리스에서는 인스턴스마다 메모리가 따로라 memory 모드 · memory 세션이 맞지 않기 때문입니다.
- **한 프로세스에 하나** — MySQL 연결(`globalThis.ozSequelize`) · Redis 연결(`ozRedis`) · memory 표(`ozMemory`) · 임시 비밀값(`ozTemporarySecret`)은 globalThis에 둡니다. `next dev`가 파일을 고칠 때마다 모듈을 다시 읽어도 연결이 쌓이지 않고, 예시 데이터에 쓴 글 · 로그인이 이어집니다.
- **시험도 같은 조립** — `createContainer(readServerEnv({}, "test"), { logger: createLogger("silent") })`. 시험마다 새 memory 표 · 세션 · 캐시를 넣을 수 있고, memory 구현에 시계(`now`)를 넣어 TTL을 앞당겨 봅니다.

## 5. 인증 — 쿠키 + JWT `{ id, sid }` + 세션 저장소

```
로그인   POST /api/auth/login { email, password }
           → 비밀번호 비교(bcrypt — 없는 이메일도 같은 시간)
           → sid = randomUUID() → 세션 저장소에 「oz-fullstack-next:session:<sid> → 사람 번호」(TTL = SESSION_TTL_SECONDS)
           → 토큰 = JWT { id, sid }(HS256, 만료 = 같은 TTL)
           → 200 { data: 나 } + Set-Cookie: oz_fullstack_next_session=토큰; HttpOnly; SameSite=Lax; (운영) Secure; Max-Age=TTL
요청마다  쿠키 → jwt.verify(서명 · 만료) → 세션 저장소에 sid가 있고 사람 번호가 같은지 → { id, sid }   (requireAuth)
로그아웃  POST /api/auth/logout → 세션 키를 지움 → 204 + 쿠키 지우기 → 같은 토큰을 다시 보내도 401
```

- **JWT만 쓸 때와 다른 점(DAY 60)** — JWT는 서명 · 만료만 보므로, 로그아웃해도 만료 전까지는 그 토큰이 통합니다. 서버가 세션 키를 함께 보면 로그아웃 · 강제 로그아웃이 바로 됩니다. 대신 요청마다 세션 저장소를 한 번 읽습니다.
- **세션을 Redis에 두는 까닭** — 서버가 여럿(Vercel 인스턴스)이면 메모리에 둔 세션은 그 인스턴스만 압니다. 모든 인스턴스가 함께 보는 Redis에 두어야 어느 인스턴스가 받아도 같은 세션입니다.
- **쿠키** — `HttpOnly`(브라우저의 JavaScript가 읽지 못함 — 화면 코드가 해킹돼도 토큰을 꺼내 가지 못함) · `SameSite=Lax`(다른 사이트에서 보낸 POST · PATCH · DELETE에는 붙지 않음) · 운영에서 `Secure`. 쓰기 요청은 `sameOrigin`이 Origin을 한 번 더 봅니다.
- **역할은 토큰에 넣지 않음** — 권한을 볼 때 `auth.actorOf(user)`가 그때그때 사람을 읽습니다(역할을 바꾸면 바로 반영, 지워진 사람은 401).
- **`src/proxy.ts`** — `/me` 아래 주소에 쿠키가 없으면 `/login?next=…`로 보내기만 합니다(Next.js 문서가 권하는 「낙관적 확인」 — 쿠키가 있는지만). 토큰 확인은 `/api`의 requireAuth가, 화면 가드는 `RequireAuth`(`app/_components`)가 한 번 더 봅니다.
- **401 문장** — 「로그인이 필요합니다」(쿠키 없음) · 「토큰이 만료되었습니다」 · 「토큰이 올바르지 않습니다」 · 「로그인 세션이 없습니다. 다시 로그인하세요」(로그아웃 · 세션 만료). 쿠키가 있는데 401이면 응답에 쿠키 지우기를 붙여, proxy.ts가 낡은 쿠키를 보고 통과시키지 않게 합니다.
- **화면** — `api.auth.onChange`(`src/api/http/auth.ts`)가 처음 구독할 때 `GET /api/auth/me`로 지금 로그인한 사람을 받고, 어떤 요청이든 401이면 「로그아웃됨」으로 알립니다. 화면 코드는 토큰을 보지 않습니다.

## 6. 권한

`src/models/policies.ts`의 `can` 한 곳에 「누가 무엇을 고치고 지울 수 있는가」를 적습니다.

```ts
export const can = {
  updatePost: (actor, post) => isOwner(actor, post),
  deletePost: (actor, post) => isOwner(actor, post) || isAdmin(actor),
  deleteComment: (actor, comment, post) => isOwner(actor, comment) || (post !== null && isOwner(actor, post)) || isAdmin(actor),
  …
};
```

- **막는 곳은 services** — `if (!can.updatePost(actor, post)) throw forbidden("내 글만 고칠 수 있습니다");`
- **보이는 곳은 화면** — 같은 함수로 「고치기 · 지우기」 단추를 보일지 정합니다(`PostScreen` · `AlbumScreen`). 단추를 숨겨도 막는 것은 서버입니다.
- 쓴 사람(`userId`)은 본문이 아니라 토큰의 사람입니다 — 본문에 `userId`를 넣어 보내도 무시합니다.

## 7. 캐시 — 글 하나 · 글 목록

```
읽기   posts.get(3)  → 캐시 「oz-fullstack-next:cache:posts:3」 → 있으면 그대로(HIT)
                                                            → 없으면 저장소 → 캐시에 둠(TTL = CACHE_TTL_SECONDS)(MISS)
쓰기   posts.update(3) → 저장소 → 캐시 posts:3 · posts:list 지움 → 다음 읽기는 새 값
```

- 캐시하는 것은 글 하나(`posts:<번호>`)와 전체 목록(`posts:list`)뿐 — `?userId=` 목록은 캐시하지 않습니다(지울 키가 많아짐).
- 글을 지우면 댓글도 지우고(서비스가 차례로, 표의 `ON DELETE CASCADE`가 뒤를 받침) 두 키를 지웁니다.
- 캐시는 포트(`infra/ports.ts`의 `Cache`)만 보고 씁니다. Redis · memory · 끔 가운데 무엇이 들어올지는 container.ts가 정합니다. 캐시가 실패하면(Redis 끊김) 요청이 500으로 끝납니다 — 캐시를 건너뛰게 하려면 `Cache` 구현 안에서 오류를 잡습니다.

## 8. 오류 — 모양 하나

| 상황 | 상태 | 본문 |
|---|---|---|
| 성공 | 200 · 201 | `{ data }` |
| 성공(본문 없음 — 지우기 · 로그아웃) | 204 | 없음 |
| 입력이 규칙에 맞지 않음 | 400 | `{ error: { message, fields: { 필드: 까닭 } } }` |
| 깨진 JSON | 400 | `{ error: { message: "JSON 형식이 올바르지 않습니다" } }` |
| 로그인 필요 · 토큰 · 세션 | 401 | `{ error: { message } }` |
| 권한 없음 · 다른 사이트의 쓰기 요청 | 403 | `{ error: { message } }` |
| 없는 데이터 · 숫자가 아닌 번호 · 없는 주소 | 404 | `{ error: { message } }` |
| 이미 있는 이메일 | 409 | `{ error: { message } }` |
| 본문 32kb 넘음 | 413 | `{ error: { message: "본문이 너무 큽니다" } }` |
| JSON이 아닌 본문 | 415 | `{ error: { message } }` |
| 요청 제한 | 429 | `{ error: { message } }` + `Retry-After` |
| 예상 못 한 오류 | 500 | `{ error: { message: "서버에서 오류가 났습니다" } }` — 자세한 것은 서버 로그에만 |
| 운영인데 키가 빔 | 503 | `{ error: { message, missing: [키 이름] } }` |

- 오류는 던집니다 — `throw notFound("글을 찾을 수 없습니다")`(`lib/httpError.ts`의 `badRequest` · `unauthorized` · `forbidden` · `notFound` · `conflict`), 입력 오류는 `parseFields`가 `ValidationError`를. 응답으로 바꾸는 곳은 `errorHandler` 하나입니다.
- 주소의 번호가 숫자가 아니면(`/api/posts/abc`) 404입니다 — 없는 것과 같기 때문입니다. 쿼리의 번호가 틀리면(`?userId=abc`) 400 · fields입니다.
- 화면은 `{ error: { message, fields } }`를 `ApiError`로 받아 문장을 그대로 보여 줍니다(`src/api/errors.ts`).

## 9. 환경 변수

```
.env.local · Vercel Environment Variables
  ↓
src/server/config/currentEnv.ts   serverEnv = readServerEnv({ DB_HOST: process.env.DB_HOST, … }, NODE_ENV)   ← 서버 키를 읽는 곳 하나
src/server/config/env.ts          SERVER_ENV_GROUPS(묶음 · 비었을 때 하는 일) · 형식 확인 · 기본값          ← 이름 · 쓰임을 적는 곳
src/shared/config/currentEnv.ts   env = readEnv({ NEXT_PUBLIC_GA_ID: process.env.NEXT_PUBLIC_GA_ID, … })    ← 화면 키(브라우저로 감)
  ↓
container.ts   모드 · 구현 고르기         handle.ts   운영 503 · 첫 요청 로그        /api/health   { mode, missing }
layout.tsx     EnvNotice(서버 묶음 + 화면 묶음 + memory 모드의 예시 계정)
```

- **묶음** — 묶음 안의 키가 모두 있어야 그 기능이 켜집니다. 비었거나 형식이 틀린 키는 이름만 `missing`에 들어갑니다(값은 어디에도 찍지 않음).
- **운영(`NODE_ENV=production` — `next build` · `next start` · Vercel)** — 묶음 하나라도 비면 `ready=false` → `/api`가 503. 문서(`/docs` · `/api/openapi.json`)는 열립니다.
- **이름을 하나씩** — Next.js는 `process.env.NEXT_PUBLIC_이름`을 글자 그대로 적은 곳만 브라우저 코드에 값으로 바꿔 넣습니다. 그래서 `currentEnv.ts`가 키마다 한 줄을 적고, 서버 쪽도 같은 모양으로 맞춥니다. 층 검사가 스키마의 키 목록과 같은지 봅니다.

## 10. 서버와 브라우저의 경계

| 어디서 | 파일 | 무엇을 import하나 |
|---|---|---|
| 서버 | `src/app/api/**/route.ts` | `@/server/handle`만 |
| 서버 | `page.tsx` · `layout.tsx` · `sitemap.ts` · `robots.ts` | 데이터는 `@/server/pages`만(services를 바로 부름 — 메타데이터에 필요한 만큼) |
| 서버 | `src/proxy.ts` | 쿠키 이름(`SESSION_COOKIE`) · 주소(`paths`)만 — 서버 env를 읽지 않음 |
| 브라우저 | `"use client"` 파일(`_components` · features) | 서버 코드를 import하지 않음 — 데이터는 훅 → store → `@/api` → `/api` |

- **Cache Components** — `next.config.ts`의 `cacheComponents: true`(Next.js 16 템플릿). 주소의 값(`[id]`)을 읽는 화면은 page.tsx에서 `<Suspense>` 안에 두고, 메타데이터가 주소의 값을 읽는 페이지(글 · 앨범 · 사람)는 `<DynamicMarker />`로 「요청 때 그리는 페이지」라고 밝힙니다. `/me` 아래는 `export const instant = false`(가드가 브라우저에서 그림).
- **route.ts는 늘 요청 때 돎** — handle이 요청 정보(`request.url`)를 맨 앞에서 읽으므로 빌드가 응답을 미리 만들지 않습니다(`next build` 표에서 `ƒ`).
- **루트 레이아웃의 알림은 빌드할 때 값** — `EnvNotice`에 넘기는 서버 묶음은 빌드할 때의 환경 변수로 그려집니다(정적 껍데기). 키를 바꾸면 다시 배포합니다.

## 11. 화면 — store와 훅

- 기능의 store는 `defineStore(이름, () => createResourceStore(api.posts, { order }))`(`src/shared/data/storeContext.tsx`)로 만들고 Provider를 `src/app/providers.tsx`의 목록에 둡니다(Zustand 문서 「Setup with Next.js」 — 모듈에 store 하나를 두지 않음).
- `createResourceStore` — 필터마다 목록 · id마다 항목, 쓰기 · 고치기 · 지우기가 성공하면 맞는 목록과 항목을 함께 바꿈. 불러오는 값은 `Loadable<T>`(`{ data, status, error }`)이고 `<AsyncContent>`가 받는 중 · 오류 · 비었음을 그립니다.
- `@/api`(`src/api/http`) — `fetch('/api/…', { credentials: "same-origin" })`, `{ data }`를 풀고 실패는 `ApiError`로. 댓글 · 사진의 목록 · 더하기는 부모 주소(`/api/posts/:id/comments` · `/api/albums/:id/photos`)로 갑니다.
- 입력 칸의 `maxLength`는 models 규칙에서 — 서버의 입력 확인 · 표의 VARCHAR · openapi의 maxLength와 같은 숫자입니다.

## 12. API 문서 · 시험

- `src/server/docs/openapi.json`(OpenAPI 3.0) — `GET /api/openapi.json`이 그대로, `/docs`가 Swagger UI로 보여 줍니다. Swagger UI는 jsDelivr의 `swagger-ui-dist`를 판을 고정해 읽고 `integrity`(SRI)를 붙입니다. `/docs`의 CSP는 그 CDN과 띄우는 스크립트 하나(sha256)만 허락합니다.
- `npm run check:openapi` — route.ts 목록 ↔ paths · 메서드, 입력 스키마의 글자 수 ↔ models, `$ref`. `test/http/openapi.test.ts` — 문서의 모든 동작을 쿠키 없이 불러 「로그인 필요」가 실제와 같은지.
- `test/unit` — 환경 변수 · 쿠키 · 토큰 · 비밀번호 · 권한 · 캐시 · 세션 TTL · 요청 제한 창. `test/http` — route.ts가 부르는 함수를 표준 Request로(가입 · 로그인 · 글 · 댓글 · 앨범 · 사진 · 사람 · 403 · 413 · 415 · 429 · 503 · 404). `npm run test:db`는 같은 http 시험을 MySQL에.

## 13. 메타데이터 · sitemap · robots · 방문 통계

- 루트 레이아웃의 `metadata` — `metadataBase` · 제목 틀(`%s | 오즈 풀스택`) · 설명 · Open Graph 기본값.
- 글 · 앨범 · 사람 페이지의 `generateMetadata` — `pageData.post(id)` 등(`src/server/pages.ts`)으로 읽어 제목 · 설명 · canonical · Open Graph(앨범은 첫 사진). 못 읽으면(운영 키 없음 · 없는 번호) 기본 제목.
- `sitemap.ts` — 목록 셋과 글 · 앨범 · 사람 주소, `"use cache"` + `cacheLife("hours")`. `robots.ts` — `/me` · `/api/` · `/dev/`를 막음.
- Google Analytics — `NEXT_PUBLIC_GA_ID`가 있을 때만 `<GoogleAnalytics>`(`@next/third-parties`), 이벤트는 가입 · 로그인(`sign_up` · `login`)만 `trackEvent`로. page_view는 GA 향상된 측정이 셉니다.
