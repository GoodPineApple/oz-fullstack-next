# 배포 — Vercel 하나 + TiDB Cloud + Redis Cloud

화면과 API가 한 앱이라 Vercel 프로젝트 하나로 올라갑니다. `/api`의 Route Handler는 Vercel Functions(Node.js)로 돕니다.

## 올리기 전

- [ ] `npm run check` 통과
- [ ] TiDB Cloud에 데이터베이스를 만들고 `db/schema.sql`을 실행했음(README 3장). 예시 데이터를 넣을지 정했음 — 예시 계정의 비밀번호는 README에 있으므로 운영 DB에서는 넣지 않거나 지움(README 6장)
- [ ] Redis Cloud 데이터베이스의 `REDIS_URL`을 구했음(README 4장)
- [ ] 운영용 `JWT_SECRET`을 새로 만들었음(32자 이상 — 개발에 쓴 값을 다시 쓰지 않음)

  ```bash
  node -p "require('node:crypto').randomBytes(32).toString('hex')"
  ```

- [ ] `.env.local`이 git에 없음 — `git status`에 보이지 않아야 함
- [ ] 개인정보 처리방침에 방문 통계(Google Analytics)를 적음 — GA를 쓸 때

## Vercel

1. GitHub에 올린 저장소를 vercel.com → Add New → Project에서 Import
2. Framework는 Next.js로 잡힘 — 명령은 그대로(`npm run build`)
3. Environment Variables에 README 2장 표의 키를 같은 이름으로 넣음 — `DB_HOST` · `DB_PORT` · `DB_NAME` · `DB_USER` · `DB_PASSWORD` · `DB_SSL` · `JWT_SECRET` · `REDIS_URL`(운영에서 꼭), `NEXT_PUBLIC_GA_ID`(쓸 때), `APP_NAME` · `SESSION_TTL_SECONDS` · `CACHE_TTL_SECONDS`(바꿀 때만). `VERCEL_PROJECT_PRODUCTION_URL`은 Vercel이 넣으므로 적지 않음
4. Deploy → 받은 주소의 `/api/health`가 `{ "data": { "status": "ok", "mode": "database", "missing": [] } }`인지 봄. 503이면 `error.missing`의 키를 3에 더하고 다시 배포(화면 맨 위 알림에도 같은 이름이 보임)
5. 받은 주소에서 회원가입 · 로그인 · 글쓰기 · 로그아웃을 해 봄 — 로그인 쿠키는 운영에서 Secure(https에서만)
6. `/sitemap.xml` · `/robots.txt`의 주소가 배포 도메인인지, 글 주소를 Slack · 카카오톡에 붙였을 때 제목이 보이는지 확인
7. GA를 넣었으면 GA 보고서의 실시간(Realtime)에서 방문이 보이는지 확인

## 알아 둘 것

- **연결 수** — 요청이 몰리면 Vercel이 인스턴스를 여럿 띄우고, 인스턴스마다 MySQL 연결 풀(최대 5 — `src/server/infra/database.ts`)과 Redis 연결 하나를 둡니다. TiDB Cloud · Redis Cloud 무료 등급의 연결 수 한도를 넘으면 오류가 나므로, 그때는 풀 크기를 줄이거나 등급을 올립니다.
- **요청 제한의 IP** — `x-forwarded-for`의 첫 값(없으면 `x-real-ip`)으로 셉니다(`src/server/middlewares/clientIp.ts`). Vercel 문서(Request headers)는 이 머리를 요청한 쪽의 공개 IP라고 적고, IP를 꾸미지 못하게 덮어쓴다고 적습니다. 다른 곳(직접 띄운 서버 등)에 올리면 앞의 프록시(Nginx 등)가 이 머리를 덮어쓰게 해야 합니다 — 그대로 두면 요청한 쪽이 머리를 꾸며 제한을 피할 수 있습니다.
- **프록시 뒤에 직접 띄울 때(next start)** — 쓰기 요청의 Origin을 `X-Forwarded-Host`(없으면 `Host`)와 비교하므로, 프록시가 브라우저가 보낸 호스트를 넘겨야 합니다(Nginx는 `proxy_set_header Host $host;` 또는 `X-Forwarded-Host`). 넘기지 않으면 글쓰기 · 로그인 같은 쓰기 요청이 모두 403입니다.
- **`NEXT_PUBLIC_` 값은 빌드할 때 들어감** — 바꾸면 다시 배포합니다. 서버 키도 화면 맨 위 알림은 빌드할 때의 값으로 그려지므로 다시 배포합니다.
- **예시 데이터 모드는 운영에서 켜지지 않음** — DB 값이 비면 memory 모드 대신 503입니다(인스턴스마다 다른 메모리를 보게 되므로).
