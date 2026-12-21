# 고른 까닭

짜임을 바꾸기 전에 읽습니다. 바꾸면 여기에 한 줄 더합니다(무엇을 · 왜). 같은 서비스를 React + Express로 나눈 판(oz-fullstack-express)과 함께 정한 스펙에서 달라진 것은 맨 아래 표에 따로 적습니다.

## 서버

| 고른 것 | 까닭 |
|---|---|
| route.ts는 `export const GET = handle((c) => c.posts.list)` 한 줄씩 | 주소 표(Express의 routes)가 폴더가 되는 것만 다르고 controllers 아래는 Express 판과 같은 층 · 같은 이름. 요청마다 거칠 일(준비 확인 · 같은 출처 · 요청 제한 · 오류)은 `handle.ts` 한 곳 |
| controllers는 표준 `Request` · `Response`만(`next/server`를 쓰지 않음) | Route Handler는 표준 Web API를 받음(Next.js 문서 route.js). `node --test`가 서버를 켜지 않고 route.ts의 함수를 그대로 부름 |
| 서버 파일마다 첫 줄 `import "server-only"` | 브라우저 파일이 import하면 Next.js 빌드가 멈춤(Next.js 문서 Server and Client Components). 시험 · 스크립트(Node)에서는 `scripts/alias.mjs`가 빈 모듈로 바꿈 |
| `serverExternalPackages: ["sequelize", "mysql2"]` | Next.js 문서(serverExternalPackages)의 방법 — 번들에 넣지 않고 Node.js가 node_modules에서 그대로 읽게. Sequelize는 방언 패키지(mysql2)를 실행 중에 이름으로 불러옴 |
| `export const runtime`을 두지 않음 | 기본이 Node.js. Cache Components를 켜면 `runtime` 설정을 지우라고 Next.js 문서(runtime)가 적음 |
| 연결 · memory 표 · 임시 비밀값은 globalThis에 하나 | `next dev`가 파일을 고칠 때마다 모듈을 다시 읽어도 연결이 쌓이지 않고, 예시 데이터에 쓴 글 · 로그인이 이어지게 |
| 조립은 처음 쓸 때(`appContainer()`) | 모듈을 읽기만 해서는 DB · Redis에 잇지 않게 |
| 운영에서 키가 비면 `/api`가 503(빈 키 이름) | Vercel에는 서버를 「켜지 않는」 단계가 없음(요청이 오면 함수가 뜸). 그래서 켤 때 멈추는 대신(Express 판의 `process.exit(1)`) 요청마다 답함. `/docs` · `/api/openapi.json`은 열림 |
| 운영에서는 memory 모드로 켜지지 않음 | 서버리스는 인스턴스마다 메모리가 따로라, 데이터 · 세션이 요청마다 달라짐 |
| 서버 파일(메타데이터 · sitemap)은 `@/server/pages`가 services를 바로 부름 | Next.js 문서 Production checklist가 서버 컴포넌트에서 Route Handler를 부르지 말라고 적음(서버 요청이 하나 더 생김) |
| 캐시 실패를 삼키지 않음 | 세션도 같은 Redis에 있어, Redis가 끊기면 로그인도 되지 않음. 캐시만 건너뛰게 하려면 `Cache` 구현 안에서 오류를 잡음 |

## 인증 · 보안

| 고른 것 | 까닭 |
|---|---|
| 로그인 토큰은 httpOnly 쿠키로 — 로그인 응답 본문에는 토큰이 없음 | 화면과 API가 같은 출처라 쿠키가 저절로 붙음. 화면의 JavaScript가 토큰을 읽지 못해, 화면 코드에 스크립트가 끼어들어도(XSS) 토큰을 꺼내 가지 못함. Express 판은 수업(DAY 55 · 60)과 같은 `Authorization: Bearer` |
| JWT `{ id, sid }` + 세션 저장소 | 수업 DAY 60과 같은 짜임 — 로그아웃 · 세션 만료가 바로 반영됨(같은 토큰도 401) |
| 쿠키 이름은 고정 상수 `SESSION_COOKIE`(`src/shared/config/app.ts`) | `src/proxy.ts` · 서버 · openapi.json이 같은 이름을 봐야 함. proxy.ts가 서버 환경 변수(`APP_NAME`)를 읽지 않게 상수로 둠 — 이름을 바꾸려면 상수를 고침 |
| 같은 출처 확인(Origin · Sec-Fetch-Site) — cors 대신 | 화면과 API가 한 출처라 cors 허용 목록이 필요 없음. 쿠키 인증은 다른 사이트가 보낸 쓰기 요청(CSRF)을 막아야 해서 `SameSite=Lax`에 더해 둘째 겹으로 |
| Origin의 호스트를 `X-Forwarded-Host`(없으면 `Host`)와 비교 — `request.url`과 비교하지 않음 | Next.js의 Server Actions와 같은 방법(Next.js 문서 Data Security). `request.url`은 브라우저가 연 주소가 아니라 `http://localhost:3201` 같은 서버 안 주소일 수 있음 — next dev에서 `Host`를 바꿔 보내도 `request.url`은 그대로임을 확인(프록시 뒤 next start에서는 확인 못 함). 브라우저는 다른 사이트의 요청에 `X-Forwarded-Host`를 붙이지 못함(미리 묻는 요청 — preflight를 이 서버가 허락하지 않음) |
| 보안 머리 셋은 `next.config.ts`의 `headers()` — helmet 대신 | helmet은 Express 미들웨어. `X-Content-Type-Options` · `Referrer-Policy` · `X-Frame-Options`를 모든 주소에. CSP는 `/docs`에만 — 화면 전체의 CSP는 Next.js 문서(Content Security Policy)의 nonce 방법이 필요해 넣지 않음 |
| `poweredByHeader: false` | `X-Powered-By: Next.js`를 보내지 않음 |
| 요청 제한은 포트(`RateLimiter`) + Redis · memory 구현 — express-rate-limit 대신 | express-rate-limit은 Express 미들웨어. 숫자(60초에 300번 · 로그인 15분에 실패 5번)와 문장은 Express 판과 같게 |
| 본문은 `readJson`이 읽음 — 32kb, JSON만(아니면 415) | `express.json({ limit })`의 몫(수업은 10kb — 글 본문 10,000자가 한글로 약 30KB라 32kb, Express 판과 같음). Route Handler는 본문을 직접 읽으므로 Content-Type이 JSON이 아니면 415로 분명히 알림(`express.json()`은 JSON이 아닌 본문을 읽지 않고 넘김) |
| 역할은 토큰에 넣지 않음 | 권한을 볼 때마다 사람을 읽어(`auth.actorOf`) 역할을 바꾸면 바로 반영, 지워진 사람은 401 |
| 쿠키가 있는데 401이면 쿠키 지우기를 붙임 | proxy.ts는 쿠키가 있는지만 봄 — 낡은 쿠키가 남으면 `/me`로 들여보낸 뒤 화면 가드가 다시 보내게 됨 |
| 내 컴퓨터의 MySQL(`DB_SSL=false`이고 주소가 localhost · 127.0.0.1 · ::1)에서만 서버의 공개 키 받기를 허락 | MySQL 8 이후의 기본 로그인 방식(caching_sha2_password)은 TLS가 없으면 서버의 공개 키가 필요하고, mysql2 3.27은 가로챌 위험 때문에 기본으로 막음(연습용 MySQL 8.0.43에서 막히는 것을 확인). 연결이 컴퓨터 밖으로 나가지 않을 때만 허락 — Express 판과 같음 |
| 운영 `JWT_SECRET`은 32자 이상 | HS256 비밀값이 짧으면 추측할 수 있음. 짧으면 형식이 틀린 키로 보고 503 |

## 데이터

| 고른 것 | 까닭 |
|---|---|
| 숫자 id(`AUTO_INCREMENT`) | JSONPlaceholder · 수업(DAY 52~)과 같음. 주소의 번호가 숫자가 아니면 없는 것과 같으니 404 |
| 공개 `User`는 `{ id, name, username }` — 이메일 · 역할은 `Me`에만 | 누구나 부르는 `GET /api/users`가 이메일 · 역할을 보이지 않게. 화면의 관리자 표시는 내 화면(`/me`)에만 |
| models 두 곳 — `src/models`(화면과 함께) · `src/server/models`(저장 행 · Sequelize) | 입력 규칙 · 권한은 화면과 서버가 같은 파일을 쓰고, 비밀번호 해시 · Sequelize는 서버에만 |
| 표는 `db/schema.sql` — `sync()`를 쓰지 않음 | 표의 모양을 SQL 파일 하나로 보고 TiDB SQL Editor에서 그대로 실행. `sync()`는 코드가 표를 바꿈 |
| 예시 데이터는 `data.ts` 한 곳 → memory 모드 · `db/seed.sql` | 두 모드가 같은 데이터. `check:seed`가 seed.sql · schema.sql의 길이와 비교 |
| 파일 올리기 없음 — 사진은 https 주소 | Vercel의 디스크는 남지 않음(스펙 0절). 파일 저장소(S3 등)와 수업 밖 패키지가 필요해서 |

## 화면

| 고른 것 | 까닭 |
|---|---|
| 화면 본문은 브라우저(CSR), 서버 파일은 메타데이터 · sitemap · robots만 | ②(oz-starter-next)와 같은 층 — features · api를 Express 판의 화면과 나란히 놓고 볼 수 있게 |
| Cache Components(`cacheComponents: true`)를 템플릿 그대로 | Next.js 16 템플릿의 기본. 주소의 값을 읽는 화면은 `<Suspense>`, 메타데이터 페이지는 `<DynamicMarker />`, `/me` 아래는 `instant = false`(②와 같음) |
| `generateMetadata` 맨 앞에 `await connection()` | 데이터 읽기 안의 `Date.now()`(캐시 만료 시각 확인)가 미리 그리기 중에 돌면 `next dev`가 오류로 알림(확인함). Next.js 문서(Migrating to Cache Components)의 방법대로 요청 때 읽게 함 |
| 루트 레이아웃의 환경 변수 알림은 빌드할 때의 값 | 레이아웃이 정적 껍데기로 그려짐. 키를 바꾸면 다시 배포(Vercel도 환경 변수를 바꾸면 다시 배포해야 반영) |
| `?next=`는 이 사이트의 주소만 | 다른 사이트 주소를 넣은 링크로 로그인 뒤 엉뚱한 곳에 보내지 않게(`nextPathFrom`) |
| `next/image` 대신 `<img>`(사진) | 사진 주소가 사람마다 다른 사이트라 `images.remotePatterns`에 미리 적을 수 없음 |
| 글꼴은 시스템 글꼴 | `next/font/google`은 빌드할 때 Google Fonts에서 글꼴을 받음 |
| shadcn/ui 부품을 CLI 없이 같은 모양으로 적음 | ②와 같음 — `components.json`의 aliases가 `@/shared/ui`라 `npx shadcn@latest add …`로 받으면 같은 폴더에 들어감 |

## API 문서

| 고른 것 | 까닭 |
|---|---|
| `openapi.json` 한 파일을 손으로 고침 | Express 판과 같은 파일 · 같은 주소. `check:openapi`(route.ts 목록 · 글자 수)와 `test/http/openapi.test.ts`(로그인 필요 여부)가 실제와 비교 |
| `/docs`는 Swagger UI를 jsDelivr에서 읽음(`swagger-ui-dist@5.36.0` · SRI · CSP) | swagger-ui-express는 Express 미들웨어라 쓸 수 없고, swagger-ui-react는 스펙 0절의 패키지 목록 밖. 판을 고정하고 `integrity`로 받은 파일이 바뀌지 않았는지 브라우저가 확인. 인터넷이 없으면 `/docs` 화면은 뜨지 않음(openapi.json은 그대로) |

## 도구

| 고른 것 | 까닭 |
|---|---|
| 시험은 `node --test`(Vitest · Jest 없음) | 수업 밖 도구를 아낌. Node 22.18부터 `.ts`를 바로 돌림(타입 지우기). `scripts/alias.mjs`가 `@/` · 확장자 없는 import · `server-only`를 풀어 줌 |
| HTTP 시험은 서버를 켜지 않고 route.ts의 함수를 표준 Request로 부름 | `createTestApp()`이 route.ts를 읽어 같은 함수를 부름 — 포트 없이 빠르고, 주소 · 메서드 표가 route.ts와 어긋나지 않음 |
| `verbatimModuleSyntax` · `erasableSyntaxOnly` | Node의 타입 지우기가 돌릴 수 있는 문법만 쓰게(타입은 `import type`, enum · 매개변수 속성 없음) |
| package.json에 `engines`를 두지 않음 | Vercel은 `engines.node`가 있으면 프로젝트 설정보다 그것을 봄. ②처럼 두지 않고 README에 Node 22.18 이상이라고 적음 |
| `"type": "module"` | 스크립트 · 시험을 Node가 ESM으로 바로 돌리게 |
| npm audit의 uuid 알림(moderate 2건)은 그대로 둠 | sequelize 6.37.8이 uuid 8.3.2를 씀. 알림(GHSA-w5hq-g745-h8pq)은 uuid의 v3 · v5 · v6에 `buf`를 넘길 때의 문제이고, sequelize는 v1 · v4만 부름(`node_modules/sequelize/lib`에서 확인). `npm audit fix --force`는 sequelize를 3.30으로 내리므로 하지 않음 |
| 방문 통계는 `@next/third-parties/google` | Next.js 문서(Third Party Libraries)의 방법. 같은 문서가 실험(experimental) 단계로 적음 |

## 스펙과 달라진 것

`선물저장소_백엔드_스펙_1220`(Express 판과 함께 정한 것) 기준입니다.

| 스펙 | 이 저장소 | 까닭 |
|---|---|---|
| 2절 : 예상 못 한 오류는 500 「서버 오류」 | 「서버에서 오류가 났습니다」 | Express 판 · 수업 코드(DAY57~60)와 같은 문장 — 화면에 그대로 보여도 뜻이 통하게 |
| 0절 보안 : `express.json({ limit: '10kb' })` | 본문 한도 32kb | 글 본문이 10,000자까지이고 한글은 한 글자가 3바이트라 10kb로는 4,000자 글도 413 — Express 판과 같음 |
| 0절 보안 : cors 허용 목록 · helmet · express-rate-limit · `express.json` | 같은 출처 확인 · `next.config.ts` 보안 머리 · `RateLimiter` 포트 · `readJson` | 모두 Express 미들웨어라 Route Handler에서 쓸 수 없음 — 같은 일을 위 표의 방법으로 |
| 0절 API 문서 : swagger-ui-express | CDN `swagger-ui-dist` + SRI | 위 「API 문서」 |
| 0절 테스트 : HTTP는 서버를 0번 포트로 켜고 fetch | route.ts의 함수를 표준 Request로 부름 | 위 「도구」 |
| (스펙에 없음) | JSON이 아닌 본문은 415 | 위 「인증 · 보안」 |
