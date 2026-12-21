# 오즈 풀스택 — Next.js 한 앱 판 (oz-fullstack-next)

화면(React)과 API를 **Next.js 앱 하나**에 담은 풀스택 시작 코드입니다. API는 Next.js의 Route Handler(`src/app/api/**/route.ts`)로 받고, 일은 수업의 Express 서버와 같은 층 — **controllers → services → repositories → models** — 이 합니다. 화면은 브라우저에서 그리고(CSR), 데이터는 같은 주소의 `/api`로 받습니다.

같은 서비스를 화면(React + Vite)과 서버(Express)로 나눈 판이 oz-fullstack-express입니다. 두 저장소는 층 이름 · 오류 모양 · 환경 변수 이름 · 예시 데이터가 같아서, 같은 일이 「앱 둘」과 「앱 하나」에서 어디에 들어가는지 나란히 놓고 볼 수 있습니다(12장).

| | |
|---|---|
| 화면 | Next.js 16.4.6(App Router · Cache Components) · React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui · Zustand 5 |
| API | Next.js Route Handler → controllers → services → repositories → models(Node.js 런타임) |
| DB | MySQL(TiDB Cloud) + Sequelize 6 · mysql2 — 표는 SQL 파일(`db/schema.sql`) |
| 로그인 | bcrypt · JWT `{ id, sid }` · 세션 저장소(Redis) — 토큰은 httpOnly 쿠키에 |
| 캐시 · 요청 제한 | Redis(Redis Cloud) |
| 문서 | OpenAPI 3(`src/server/docs/openapi.json`) · Swagger UI(`/docs`) |
| 배포 | Vercel 하나 + TiDB Cloud + Redis Cloud |

예시 데이터는 JSONPlaceholder처럼 사람(users) · 글(posts) · 댓글(comments) · 앨범(albums) · 사진(photos)입니다.

## 1. 바로 켜기

키 없이 켜집니다. Node.js 22.18 이상이 필요합니다(`npm test` · `npm run seed:sql`이 TypeScript 파일을 Node로 바로 돌림 — 수업에서 설치한 Node.js 26이면 됩니다).

```bash
npm ci
```

```bash
npm run dev
```

http://localhost:3201 을 엽니다. DB · Redis 값이 없으면 **memory 모드**로 켜집니다 — 예시 데이터를 서버 메모리에 넣고, 세션 · 캐시 · 요청 제한도 메모리에 둡니다(서버를 다시 켜면 처음으로). 화면 맨 위 알림에 비어 있는 키 이름과 예시 계정이 보입니다.

| 예시 계정 | 비밀번호 | 역할 |
|---|---|---|
| demo@example.com | demo1234 | 관리자(admin) — 남의 글 · 앨범 · 사진 · 댓글도 지움 |
| sky@example.com | sky12345 | 회원(user) |
| sea@example.com | sea12345 | 회원(user) |

- API 문서 : http://localhost:3201/docs (Swagger UI) · 문서 파일 http://localhost:3201/api/openapi.json
- 서버 상태 : http://localhost:3201/api/health → `{ "data": { "status": "ok", "mode": "memory", "missing": [비어 있는 키 이름] } }`

## 2. 환경 변수

`.env.example`을 `.env.local`로 복사하고 값을 채웁니다(`.env.local`은 git에 올라가지 않음). 값을 바꾸면 `npm run dev`를 다시 켭니다.

```bash
cp .env.example .env.local
```

| 키 | 하는 일 | 비었을 때 — 개발(`npm run dev`) | 비었을 때 — 운영(`next start` · Vercel) |
|---|---|---|---|
| `DB_HOST` · `DB_PORT` · `DB_NAME` · `DB_USER` · `DB_PASSWORD` · `DB_SSL` | MySQL(TiDB Cloud) 접속 — 여섯이 모두 있어야 씀 | memory 모드(예시 데이터) | `/api`가 503 |
| `JWT_SECRET` | 로그인 토큰 서명 — 운영은 32자 이상 | 켤 때마다 새 임시 값(다시 켜면 모두 로그아웃) | `/api`가 503 |
| `REDIS_URL` | 세션 · 캐시 · 요청 제한을 Redis에 | 서버 메모리에 | `/api`가 503 |
| `APP_NAME` | Redis 키 앞말(`앱이름:session:…`) — 한 Redis를 여러 앱이 나눠 써도 겹치지 않게 | 기본값 `oz-fullstack-next` | 기본값 |
| `SESSION_TTL_SECONDS` | 로그인이 이어지는 시간(초) — 토큰 만료 · 세션 TTL · 쿠키 Max-Age가 같음 | 기본값 3600 | 기본값 |
| `CACHE_TTL_SECONDS` | 글 하나 · 글 목록 캐시 시간(초), 0이면 캐시 끔 | 기본값 60 | 기본값 |
| `NEXT_PUBLIC_GA_ID` | Google Analytics 4 측정 ID — **브라우저 코드에 들어감** | 방문 통계를 보내지 않음 | 같음 |

- 비어 있거나 형식이 틀린 키는 **이름만** 세 곳에 보입니다 — 화면 맨 위 알림, 첫 요청 때 서버 로그, `GET /api/health`. 값은 어디에도 찍지 않습니다.
- 운영에서 묶음 하나라도 비면 `/api`는 이렇게 답합니다(`/docs` · `/api/openapi.json`은 열림). 키를 넣고 다시 배포하면 사라집니다.

  ```json
  { "error": { "message": "서버 설정이 끝나지 않았습니다 — 비어 있는 환경 변수를 넣고 다시 배포하세요", "missing": ["JWT_SECRET", "REDIS_URL"] } }
  ```

- 키 이름 · 하는 일은 두 파일에만 적습니다 — 서버 `src/server/config/env.ts`, 화면 `src/shared/config/env.ts`. 새 키는 `docs/recipes/add-env-key.md`.

## 3. TiDB Cloud 잇기

DAY 44에 빌린 TiDB Cloud Starter를 그대로 씁니다.

1. SQL Editor에서 이 앱의 데이터베이스를 만듭니다 — `CREATE DATABASE oz_fullstack_next;` → `USE oz_fullstack_next;`
2. 같은 창에 `db/schema.sql`을 붙여 넣고 모두 실행 → 이어서 `db/seed.sql`을 실행합니다(표 다섯 · 예시 데이터).
3. `.env.local`에 Connect 창의 값을 적습니다 — `DB_HOST`(주소) · `DB_PORT=4000` · `DB_NAME=oz_fullstack_next` · `DB_USER`(접두사가 붙은 사용자) · `DB_PASSWORD` · `DB_SSL=true`.
4. `npm run dev`를 다시 켜고 http://localhost:3201/api/health 의 `mode`가 `database`인지 봅니다.

붙지 않을 때는 DAY 53 README의 표처럼 `DB_PORT=4000`(3306이 아님) · 사용자 접두사 · `DB_SSL=true` · 비밀번호를 Connect 창과 비교합니다. 내 컴퓨터의 MySQL이면 `127.0.0.1` · `3306` · `DB_SSL=false`.

## 4. Redis Cloud 잇기

DAY 59에 만든 Redis Cloud 무료 데이터베이스를 그대로 씁니다. 데이터베이스 화면의 **Connect** → Redis CLI 칸의 `-u` 뒤 주소(`redis://default:비밀번호@호스트:포트`)를 `.env.local`의 `REDIS_URL=`에 적습니다(가린 비밀번호는 눈 모양 단추로 본 값으로). 다시 켜면 세션 · 캐시 · 요청 제한이 Redis로 갑니다 — 키는 `oz-fullstack-next:session:…` · `oz-fullstack-next:cache:…` · `oz-fullstack-next:rate:…`.

**운영에서 Redis가 꼭 있어야 하는 까닭** — Vercel은 요청에 따라 서버 인스턴스를 여럿 띄웁니다. 세션을 인스턴스의 메모리에 두면, 로그인한 인스턴스와 다음 요청을 받은 인스턴스가 다를 때 세션이 없다고 401이 납니다. 세션을 모든 인스턴스가 함께 보는 Redis에 두면 어느 인스턴스가 받아도 같은 세션을 봅니다(DAY 60).

## 5. Google Analytics 잇기

GA4 속성의 웹 스트림 측정 ID(`G-`로 시작)를 `NEXT_PUBLIC_GA_ID=`에 적습니다. `src/app/layout.tsx`가 Next.js 문서(Third Party Libraries)대로 `@next/third-parties`의 `<GoogleAnalytics>`를 한 번 넣습니다. 페이지 조회는 GA의 향상된 측정이 세므로 코드에서 page_view를 보내지 않고, 가입 · 로그인 같은 이벤트만 `trackEvent`(`src/shared/analytics`)로 보냅니다.

## 6. 데이터 초기화

- **memory 모드** — `npm run dev`를 다시 켜면 예시 데이터로 돌아갑니다.
- **MySQL** — TiDB SQL Editor에서 표를 지우고 `db/schema.sql` → `db/seed.sql`을 다시 실행합니다. 명령 하나로는 아래(`.env.local`의 DB_ 값으로 연결, 데이터가 모두 사라지므로 `--yes`가 있어야 하고 운영에서는 하지 않음).

  ```bash
  npm run db:reset -- --yes
  ```

- **예시 데이터 바꾸기** — `src/server/db/seed/data.ts` 한 곳을 고치고 `npm run seed:sql`로 `db/seed.sql`을 다시 만듭니다. memory 모드는 같은 파일을 읽습니다.
- **관리자 만들기** — 가입한 계정을 SQL로 바꿉니다 : `UPDATE users SET role = 'admin' WHERE email = '내 이메일';` 화면에서 역할을 바꾸는 기능은 없습니다.
- **서비스를 열기 전** — 예시 계정 셋은 비밀번호가 이 README에 있습니다. 운영 DB에서는 지우거나(`DELETE FROM users WHERE id IN (1, 2, 3);` — 글 · 앨범을 먼저 지움) seed.sql을 넣지 않습니다.

## 7. 폴더

```
src/
  app/                    주소(Next.js App Router)
    api/**/route.ts       API 주소 — controller를 고르기만 : export const GET = handle((c) => c.posts.list)
    api/[[...path]]/      없는 /api 주소 → 404
    docs/route.ts         Swagger UI(/docs)
    **/page.tsx · layout  화면 주소 · 메타데이터(서버에서 @/server/pages로 읽음)
    **/_components/       화면(브라우저, "use client")
  proxy.ts                /me 아래 — 로그인 쿠키가 없으면 /login으로 보내기만
  features/<이름>/         기능 하나의 store · 훅 · 화면 부품
  api/                    브라우저의 데이터 조회부 — fetch('/api/…')
  models/                 데이터 모양 · 입력 규칙 · 권한 규칙(can) — 화면과 서버가 함께 씀
  shared/                 화면 부품(ui) · 도구(lib) · 설정(config) · 방문 통계(analytics)
  server/                 서버 코드 — 파일마다 첫 줄 import "server-only"
    handle.ts             route.ts와 controllers를 잇는 곳(요청 로그 · 준비 확인 · 같은 출처 · 요청 제한 · 오류 처리)
    container.ts          조립 한 곳 — 모드에 따라 구현을 골라 넣음
    pages.ts              서버 파일(메타데이터 · sitemap)이 데이터를 읽는 창구
    controllers/          HTTP 일 — 요청에서 값 꺼내기 · 입력 확인 · { data } 응답
    services/             규칙 — 권한(403) · 캐시 · 함께 지우기 · 로그인 · 세션
    repositories/         저장 — contracts.ts(계약) · sequelize/(MySQL) · memory/(예시 데이터)
    models/               서버 쪽 모델 — Sequelize 모델 정의(sequelize/) · 저장 행 타입
    middlewares/          requireAuth · 요청 제한 · 본문 읽기 · 같은 출처 · 준비 확인 · 오류 처리 · 없는 주소
    infra/                연결과 포트 — ports.ts(세션 저장소 · 캐시 · 요청 제한) · redis.ts · memory.ts · database.ts
    lib/                  httpError · logger · password · token · cookies · http
    config/               환경 변수 스키마(env.ts) · 읽는 한 곳(currentEnv.ts) · 상수
    db/seed/              예시 데이터(data.ts) 한 곳
    docs/openapi.json     API 문서
db/                       schema.sql(표 다섯) · seed.sql(npm run seed:sql이 만듦)
scripts/                  층 검사 · 예시 데이터 SQL · openapi 검사 · db:reset
test/                     node --test — unit/(규칙 · 도구) · http/(route.ts가 부르는 함수를 표준 Request로)
docs/                     PRODUCT · ARCHITECTURE · DECISIONS · DEPLOY · recipes/
```

## 8. 요청이 지나가는 길

글 쓰기(`POST /api/posts`)를 예로 :

```
브라우저  PostForm → usePostMutations(훅) → posts store → api.posts.create → fetch POST /api/posts (쿠키는 브라우저가 붙임)
   │
Next.js   src/app/api/posts/route.ts   export const POST = handle((c) => c.posts.create)
   │
handle    요청 정보 → 준비 확인(운영에서 키가 비면 503) → 같은 출처 확인(403) → 요청 제한(429) → controller
   │                                                                     오류가 나면 errorHandler → { error: { message } }
controller  requireAuth(쿠키 → 토큰 확인 → 세션 저장소에 sid가 있는지, 없으면 401) → readJson(413 · 415 · 400)
   │        → parseFields(models의 규칙, 틀리면 400 · fields) → service
service   (권한은 여기서 — 고치기 · 지우기는 src/models/policies.ts의 can, 어기면 403) → repository → 캐시 지우기
   │
repository  sequelize(MySQL) 또는 memory(예시 데이터) — 고르는 곳은 container.ts 한 곳
   │
응답      201 { data: 글 } → store가 목록 맨 앞에 넣음 → 화면이 다시 그려짐
```

서버에서 그리는 것은 메타데이터 · sitemap · robots뿐입니다. `generateMetadata`는 `/api`를 거치지 않고 `@/server/pages`로 services를 바로 부릅니다(같은 프로세스 안).

## 9. 명령

| 명령 | 하는 일 |
|---|---|
| `npm run dev` | 개발 서버 http://localhost:3201 |
| `npm run build` · `npm start` | 운영 빌드 · 운영 서버(3201) — 운영 키가 비면 `/api`가 503 |
| `npm test` | 시험(node --test) — memory 모드, 서버를 켜지 않음 |
| `npm run test:db` | 같은 http 시험을 MySQL에(`.env.test`의 DB_ 값, 시험마다 표를 지우고 다시 넣음 — 시험용 DB만) |
| `npm run check` | 끝났다고 말하기 전에 — lint · 층 검사 · 예시 데이터 · openapi · 타입 · 시험 · build |
| `npm run check:layers` | 층 · 서버와 브라우저의 경계 · 환경 변수를 읽는 자리 |
| `npm run check:openapi` | openapi.json ↔ route.ts 목록 · models 글자 수 |
| `npm run seed:sql` · `npm run check:seed` | 예시 데이터 → db/seed.sql · 예시 데이터 ↔ seed.sql ↔ models ↔ schema.sql 길이 |
| `npm run db:reset -- --yes` | MySQL의 표 다섯을 지우고 schema.sql → seed.sql |

## 10. 배포

Vercel에 저장소를 잇고 Environment Variables에 2장의 키를 넣습니다. 차례는 `docs/DEPLOY.md`.

## 11. 수업 어느 날과 이어지는지

| 날 | 수업 | 이 저장소에서 |
|---|---|---|
| DAY 40 | Next.js 기초와 SEO · GEO | App Router(`src/app`) · `generateMetadata` · sitemap · robots |
| DAY 41 | TypeScript 기초와 React 적용 | 모든 코드가 TypeScript — 데이터 모양은 `src/models` |
| DAY 42 | 프론트엔드 최종 정리 | Next.js 사용 전략 가운데 Route API(`app/api/**/route.ts`)로 서버를 만드는 방법 — 이 저장소가 그 방법을 층으로 키운 모양 |
| DAY 43~47 | 데이터베이스 | `db/schema.sql` — 표 다섯 · 외래키 · 생성 · 수정 기록 열 넷(DAY 44 · 45 데이터 모델링의 규칙) |
| DAY 50 | Express 기본 개념 및 라우팅 | 주소 = 폴더(`src/app/api/posts/[id]/route.ts`) · 메서드 = export 이름(GET · PATCH · DELETE) |
| DAY 51 | Middleware 및 API 설계 | `handle.ts`의 차례 · 성공 `{ data }` · 실패 `{ error: { message } }` · 본문 32kb 제한 |
| DAY 52~53 | ORM · MySQL 연동 | Sequelize 모델(`src/server/models/sequelize`) · `repositories/sequelize` · TiDB Cloud |
| DAY 55 | 비밀번호 암호화 및 인증 | bcrypt(`lib/password.ts`) · JWT(`lib/token.ts`) · `requireAuth` · 같은 주소(`/auth/signup` · `login` · `me` · `logout`) |
| DAY 56 | 파일 업로드 | 이 판은 사진을 주소(https)로만 받음 — 파일 올리기는 oz-fullstack-express |
| DAY 57 | API 오류 처리 및 테스트 | `HttpError` · 오류 처리 한 곳(`middlewares/errorHandler.ts`) · 로그인 시도 제한(실패 5번 → 429) · 정상 · 실패 케이스를 짝으로(`test/http`) |
| DAY 58 | API 문서화 | `src/server/docs/openapi.json` · `/docs`(Swagger UI) · `npm run check:openapi` |
| DAY 59 | In-memory DB · Redis 기초 | 캐시 포트와 구현(`infra/ports.ts` · `redis.ts` · `memory.ts`) · 키 앞말 `APP_NAME` |
| DAY 60 | Redis 활용 | 세션 저장소 — JWT `{ id, sid }` + 세션 키, 로그아웃하면 같은 토큰도 401 · 글 하나 · 목록 캐시와 무효화 |

## 12. oz-fullstack-express와 나란히 보기

| 같은 일 | oz-fullstack-express(앱 둘) | 이 저장소(앱 하나) |
|---|---|---|
| 주소 · 메서드 | `apps/api/src/routes/*.ts`의 표 한 줄 `{ method: "get", path, handler: (c) => c.posts.list }` | `src/app/api/**/route.ts`의 `export const GET = handle((c) => c.posts.list)` |
| 미들웨어 차례 | `apps/api/src/app.ts`의 `app.use(…)` 줄들 | `src/server/handle.ts`의 함수 하나 |
| controllers · services · repositories · models | `apps/api/src/…` | `src/server/…` — 이름과 할 일이 같음 |
| 조립 | `apps/api/src/container.ts` | `src/server/container.ts` |
| 화면과 서버가 함께 쓰는 규칙 | `packages/shared`(모델 · 입력 규칙 · 권한) | `src/models` |
| 토큰을 받는 곳 | 응답 본문 → 화면이 Authorization 머리로 | httpOnly 쿠키 → 브라우저가 저절로 |
| 다른 출처 요청 | CORS(화면 주소만 허락) | 같은 출처라 CORS가 없음 — 쓰기 요청의 Origin만 확인 |
| 운영에서 키가 비면 | 서버가 켜지지 않음 | `/api`가 503 + 빈 키 이름 |
| 배포 | 화면 Vercel · 서버 EC2(PM2 · Nginx) | Vercel 하나 |

## 라이선스

MIT — `LICENSE`
