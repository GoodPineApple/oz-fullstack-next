# AGENTS.md — oz-fullstack-next

AI 코딩 도구(Codex · Claude Code 등)가 이 저장소에서 일하기 전에 읽는 파일입니다. 사람도 같은 규칙을 따릅니다. 맨 아래 Next.js 블록은 `next dev`가 써 넣는 것이라 그대로 둡니다.

## 1. 이 저장소

- 화면과 API를 Next.js 앱 하나에 담은 풀스택 시작 코드 — 화면은 브라우저(CSR), API는 Route Handler(`src/app/api/**/route.ts`) → controllers → services → repositories → models
- 스택 : Next.js 16.4.6(App Router · Cache Components) · React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui · Zustand 5 · Sequelize 6 + mysql2(TiDB Cloud) · redis 6(Redis Cloud) · bcryptjs · jsonwebtoken · Google Analytics 4(`@next/third-parties`) · Vercel
- 예시 데이터 : JSONPlaceholder처럼 사람(users) · 글(posts) · 댓글(comments) · 앨범(albums) · 사진(photos), 역할(users.role — user · admin)
- 같은 서비스를 React + Express로 나눈 판이 oz-fullstack-express — 층 이름 · 오류 모양 · 환경 변수 이름 · 예시 데이터를 같게 둔다
- 서비스 기획은 `docs/PRODUCT.md` — 일을 시작하기 전에 먼저 읽음. 짜임의 까닭은 `docs/ARCHITECTURE.md` · `docs/DECISIONS.md`
- Next.js 16은 학습 데이터와 다를 수 있음 — 코드를 쓰기 전에 `node_modules/next/dist/docs/`의 해당 문서를 읽음(맨 아래 블록)

## 2. 폴더 지도

위 층만 아래 층을 import합니다. `npm run check:layers`(`scripts/check-layers.mjs`)가 어긴 줄을 `파일:줄`로 알려 줍니다.

**화면 쪽**

| 층 | 폴더 | 하는 일 | import해도 되는 층 |
|---|---|---|---|
| app | `src/app`(`_components` 밖) · `src/proxy.ts` | 서버 파일 — 주소(page · layout) · 메타데이터 · sitemap · robots · route.ts | 아래 모두(서버 코드는 아래 경계만) |
| 화면(screens) | `src/app/**/_components` | 주소 하나의 화면(`"use client"`) — 기능의 훅과 부품을 조립 | features · models · shared |
| features | `src/features/<이름>` | 기능 하나의 store · 훅 · 화면 부품 | api · models · shared |
| api | `src/api` | 브라우저의 데이터 조회부 — `fetch('/api/…')`, `{ data }` 풀기, 오류 → `ApiError` | models · shared |
| models | `src/models` | 데이터 모양 · 입력 규칙 · 권한 규칙(`can`) — 화면과 서버가 함께 씀 | shared |
| shared | `src/shared` | 화면 부품(ui) · 데이터 틀(data) · 도구(lib) · 설정(config) · 방문 통계(analytics) | shared |

**서버 쪽**(`src/server` — 파일마다 첫 줄 `import "server-only";`)

| 자리 | 하는 일 | import해도 되는 자리 |
|---|---|---|
| `handle.ts` | route.ts와 controllers를 잇는 곳 — 요청 로그 · 준비 확인(503) · 같은 출처(403) · 요청 제한(429) · 오류 처리 | container · controllers · middlewares · config · lib |
| `pages.ts` | 서버 파일(generateMetadata · sitemap)이 데이터를 읽는 창구 | container · services · models · db · config · lib |
| `container.ts` | 조립 한 곳 — 모드에 따라 구현을 골라 넣음 | 모두 |
| `controllers/` | HTTP 일 — 표준 Request에서 값 꺼내기 · 입력 확인(models 규칙) · service · `{ data }` · 상태 코드 | services · middlewares · models · docs · config · lib |
| `services/` | 규칙 — 권한(403) · 캐시 · 함께 지우기 · 로그인 · 세션 | repositories/contracts · infra/ports · models · config · lib |
| `repositories/` | 저장 — `contracts.ts`(계약) · `sequelize/`(MySQL) · `memory/`(예시 데이터) | 계약 · models · lib(구현은 자기 폴더와 models/sequelize) |
| `models/` | 서버 쪽 모델 — 저장 행 타입 · `sequelize/`(Sequelize 모델 정의) | models |
| `middlewares/` | requireAuth · 요청 제한 · readJson · sameOrigin · availability · errorHandler · notFound · requestLog | services · infra/ports · models · config · lib |
| `infra/` | 연결과 포트 — `ports.ts`(세션 저장소 · 캐시 · 요청 제한) · `redis.ts` · `memory.ts` · `database.ts` | infra · config · lib |
| `lib/` | httpError · logger · password · token · cookies · http | lib · config |
| `config/` | 환경 변수 스키마(`env.ts`) · 읽는 한 곳(`currentEnv.ts`) · 상수(`constants.ts`) | config |
| `db/seed/` | 예시 데이터 한 곳(`data.ts`) · memory 모드에 넣기 | repositories/memory · models · lib |

층 검사가 함께 보는 경계 :

- **서버 · 브라우저** — `src/server`는 app의 서버 파일만 import: route.ts는 `@/server/handle`만, page · layout · sitemap은 `@/server/pages`만. `"use client"` 파일은 서버 코드를 import하지 않음(동적 import도). `page` · `layout` · `route` 같은 Next.js 파일에는 `"use client"`를 두지 않음. Node 내장 모듈(`node:…`)은 서버에서만
- 서버가 쓰는 화면 쪽 자리는 `src/models` · `src/shared/lib` · `src/shared/config`뿐(순수 TypeScript)
- 패키지 자리 — `sequelize`는 `infra/database.ts` · `models/sequelize` · `repositories/sequelize`, `mysql2`는 `infra/database.ts`, `redis`는 `infra/redis.ts`, `bcryptjs`는 `lib/password.ts`, `jsonwebtoken`은 `lib/token.ts`, `@next/third-parties`는 `src/app/layout.tsx` · `src/shared/analytics`
- `src/server`는 react · next · zustand · express를 쓰지 않음(표준 Request · Response만 — `node --test`로 그대로 부르게). `src/api` · `src/models` · `src/shared/lib` · `src/shared/config`는 react · next · zustand를 쓰지 않음
- 환경 변수 이름은 스키마(`src/server/config/env.ts` · `src/shared/config/env.ts`)와 읽는 곳(같은 폴더의 `currentEnv.ts`)에만, `process.env`는 `currentEnv.ts` 두 곳에서만(`NODE_ENV`는 어디서나). 스키마와 읽는 곳의 키 목록이 같은지도 봄
- 기능끼리는 서로 import하지 않음(두 기능을 함께 쓰는 곳은 `_components`) · 기능의 `components/`는 store · hooks · api를 import하지 않음 · 기능 밖에서는 `@/features/<이름>`만, api 밖에서는 `@/api`만

## 3. 요청이 지나가는 길

```
route.ts  export const POST = handle((c) => c.posts.create)        ← 고르기만
handle    요청 정보 → 준비 확인 → 같은 출처 → 요청 제한 → controller → (오류면 errorHandler)
controller  requireAuth → readJson → parseFields(models 규칙) → service → json(data, 201)
service   권한(can → 403) → repository → 캐시 지우기
repository  sequelize 또는 memory — 고르는 곳은 container.ts 한 곳
```

- 성공 `{ data }`(204는 본문 없음), 실패 `{ error: { message } }`, 입력 오류는 `{ error: { message, fields } }`, 운영에서 키가 비면 503 `{ error: { message, missing } }`
- 화면 : `_components` → 기능의 훅 → store → `@/api`(fetch) → `/api`. 서버 파일의 메타데이터는 `@/server/pages`가 services를 바로 부름
- 로그인 : 쿠키(httpOnly, 이름은 `SESSION_COOKIE`) → 토큰 확인 → 세션 저장소에 `sid` → `{ id, sid }`. 로그아웃은 세션 키를 지움(같은 토큰도 401). `src/proxy.ts`는 `/me` 아래에서 쿠키가 없으면 `/login`으로 보내기만

## 4. 명령

- 설치 `npm ci` — package-lock.json 그대로
- 개발 `npm run dev` → http://localhost:3201 (키가 없으면 memory 모드 — 예시 계정 demo@example.com · demo1234는 관리자, 비어 있는 키는 화면 맨 위 알림에 이름으로)
- 시험 `npm test`(memory) · `npm run test:db`(`.env.test`의 시험용 MySQL — 시험마다 표를 지움)
- 확인 `npm run check` — lint · 층 검사 · 예시 데이터(`check:seed`) · openapi(`check:openapi`) · 타입(`next typegen && tsc --noEmit`) · 시험 · build
- 예시 데이터 SQL `npm run seed:sql` — `src/server/db/seed/data.ts` → `db/seed.sql`
- MySQL 초기화 `npm run db:reset -- --yes` — `.env.local`의 DB_ 값, 데이터가 모두 사라짐(운영에서는 하지 않음)

## 5. 규칙

1. **비밀값** — 저장소에는 `.env.example`만 둔다. `.env.local` · DB 비밀번호 · `JWT_SECRET` · `REDIS_URL` · 쿠키 값은 코드 · 문서 · 로그 · 대화에 넣지 않는다. 서버 로그와 응답에는 키 이름만 적는다. `NEXT_PUBLIC_`으로 시작하는 값은 브라우저 코드에 들어간다.
2. **route.ts는 고르기만** — `export const GET = handle((c) => c.posts.list);` 한 줄씩. 일은 controllers에, 요청마다 거칠 일은 `handle.ts`에. `export const runtime`은 두지 않는다(기본이 Node.js, Cache Components와 함께 쓰지 못함 — `docs/DECISIONS.md`).
3. **층마다 한 가지 일** — controllers는 HTTP(값 꺼내기 · 입력 확인 · 상태 코드), services는 규칙(권한 · 캐시 · 함께 지우기), repositories는 저장만. 권한은 services에서 `can`(`src/models/policies.ts`)으로 막고(403), 화면은 같은 `can`으로 단추를 보일지만 정한다.
4. **구현을 고르는 곳은 container.ts 하나** — services · controllers는 계약(`repositories/contracts.ts` · `infra/ports.ts`)만 안다. 새 구현(예 : 다른 캐시)은 포트에 맞춰 만들고 container.ts에서 고른다.
5. **오류는 던진다** — `throw notFound("…")` · `forbidden` · `badRequest` · `conflict` · `unauthorized`(`lib/httpError.ts`), 입력 오류는 `parseFields`가 던지는 `ValidationError`. 응답으로 바꾸는 곳은 `middlewares/errorHandler.ts` 하나. 예상 못 한 오류는 500 「서버에서 오류가 났습니다」(자세한 것은 서버 로그에만).
6. **새 데이터 종류** — `docs/recipes/add-resource.md` 차례대로 : models → schema.sql → 서버 모델 → repository(계약 · sequelize · memory) → service → controller → route.ts → openapi.json → 시험 → 화면(api · store · 훅 · 화면 · 주소).
7. **규칙은 한 곳** — 글자 수 · 고칠 수 있는 필드 · 목록 차례는 `src/models/`. 서버의 입력 확인 · Sequelize 모델 길이 · 화면 입력 칸의 maxLength가 거기서 온다. 바꾸면 `db/schema.sql`의 VARCHAR와 `openapi.json`의 maxLength도 같이 고친다 — 다르면 `npm run check`(check:seed · check:openapi)가 멈춤.
8. **표는 SQL 파일로** — `db/schema.sql`을 고치고 Sequelize 모델 정의(`src/server/models/sequelize`)를 같게 둔다. `sync()`는 쓰지 않는다. 운영 DB에 실행할 SQL은 PR의 「사람이 할 일」에 적는다.
9. **예시 데이터** — `src/server/db/seed/data.ts` 한 곳. 고치면 `npm run seed:sql`로 `db/seed.sql`을 다시 쓴다(손으로 고치지 않음).
10. **API 문서** — 주소 · 메서드 · 입력 · 응답을 바꾸면 `src/server/docs/openapi.json`도 고친다. `npm run check:openapi`가 route.ts 목록 · 글자 수를, `test/http/openapi.test.ts`가 로그인 필요 여부를 실제로 불러 비교한다.
11. **시험** — 새 API는 `test/http`에 정상 · 실패(401 · 403 · 404 · 400) 짝으로 더한다. `createTestApp()`이 route.ts를 읽어 같은 함수를 부르므로 서버를 켜지 않는다.
12. **같은 틀을 쓴다(화면)** — 읽고 쓰는 데이터는 `Repository` 계약 · `createResourceStore` · `useResource*` 훅. 기능의 store는 `defineStore`로 만들고 Provider를 `src/app/providers.tsx` 목록에 더한다(모듈에 store 하나를 두지 않음).
13. **환경 변수** — 서버 키는 `src/server/config/env.ts`의 `SERVER_ENV_GROUPS`(또는 `SERVER_ENV_DEFAULTS`)에, 화면 키는 `src/shared/config/env.ts`의 `ENV_GROUPS`에 더하고, 같은 폴더 `currentEnv.ts`에 `키: process.env.키` 한 줄. 알림 · `/api/health` · 운영 503이 따라온다. `.env.example`과 README 2장 표도 고친다(`docs/recipes/add-env-key.md`).
14. **주소 · 메타데이터** — 화면 주소는 `src/shared/config/paths.ts`에서만 만든다. 주소의 값(`[id]`)을 읽는 화면은 page.tsx에서 `<Suspense>`로 감싼다(Cache Components). 메타데이터는 `@/server/pages`로 읽는다.
15. **import** — 같은 층 안은 상대 경로, 다른 층은 `@/`. 확장자는 붙이지 않는다. 타입만 가져올 때는 `import type`(Node가 타입을 지우고 시험 · 스크립트를 바로 돌림 — `verbatimModuleSyntax`). enum · 매개변수 속성은 쓰지 않는다(`erasableSyntaxOnly`).
16. **이름** — 컴포넌트는 named export, 파일 이름은 컴포넌트와 같게(`shared/ui`는 kebab-case). Next.js 파일(page · layout)만 default export. 화면 글 · 주석 · 오류 문장은 한국어, 코드 이름은 영어.
17. **패키지** — 판은 묻고 올린다. 새 패키지를 더하면 까닭을 `docs/DECISIONS.md`에 적는다.
18. **한 번에 한 기능** — 관계없는 파일은 고치지 않는다.

## 6. 끝났다고 말하기 전에

- `npm run check` 통과(경고도 0)
- 화면을 어떻게 확인했는지 — memory 모드(`npm run dev`)에서 어느 주소에서 무엇을 눌렀는지, 어느 계정으로(관리자 demo@example.com)
- API를 바꿨으면 openapi.json · `test/http` · README의 표를 함께 고쳤는지
- 바뀐 docs(PRODUCT · ARCHITECTURE · DECISIONS · recipes)
- TiDB · Redis Cloud · GA · Vercel에서 사람이 할 일(SQL Editor에서 실행할 SQL · 새 환경 변수 넣기 등)은 따로 적음

## 7. 자주 하는 일 → `docs/recipes/`

- `add-resource.md` — 새 데이터 종류를 끝까지(예 : 북마크) — model → schema.sql → repository → service → controller → route → openapi → 화면
- `add-api.md` — 있는 데이터에 API 하나 더하기(예 : 글 검색)
- `add-env-key.md` — 새 환경 변수(API 키) — 비면 알림 · 운영 503이 저절로
- `add-component.md` — 화면 부품 만들기 · shadcn/ui 부품 더하기 · 색 바꾸기
- `rename-example.md` — 예시(posts 등)를 내 서비스의 이름으로 바꾸기 · 쓰지 않는 예시 지우기

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
