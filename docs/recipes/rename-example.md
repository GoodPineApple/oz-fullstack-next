# 예시를 내 서비스의 이름으로 바꾸기 · 쓰지 않는 예시 지우기

먼저 `docs/PRODUCT.md`의 「데이터」 표를 채웁니다 — 예 : posts → 후기(reviews), albums · photos → 지움.

## 이름 바꾸기 — posts → reviews

이름은 아래 자리에 나옵니다. 위에서 아래로 고치고, 한 묶음마다 `npm run typecheck`.

1. 모델 — `src/models/post.ts` → `review.ts`(타입 · `postModel` → `reviewModel`), `src/models/index.ts`, `src/models/policies.ts`의 `updatePost` · `deletePost`
2. 표 — `db/schema.sql`(표 · 인덱스 이름), `scripts/seed-sql.ts`(INSERT · `COLUMN_RULES`), `src/server/db/seed/data.ts`. 이미 운영 DB가 있으면 SQL Editor에서 `RENAME TABLE posts TO reviews;`
3. 서버 — `src/server/models/sequelize`(define 이름 · 표 이름) · `repositories`(contracts · sequelize · memory) · `services/posts.ts`(캐시 키 `posts:list` · `posts:<번호>`도) · `controllers/posts.ts` · `services/index.ts` · `controllers/index.ts` · `src/server/pages.ts`
4. 주소 — `src/app/api/posts` 폴더 → `src/app/api/reviews`(API 주소가 바뀜), `src/server/docs/openapi.json`의 paths · schemas, `scripts/check-openapi.ts`의 `INPUT_SCHEMAS`
5. 화면 — `src/api`(contracts · http), `src/features/posts` → `reviews`, `src/app/posts` 주소 폴더, `src/shared/config/paths.ts`, `src/app/providers.tsx`, `SiteHeader` 메뉴, `src/app/sitemap.ts`, 화면 글
6. 시험 — `test/http/posts.test.ts` 등, README · docs
7. 찾기 — 남은 이름이 없을 때까지 :

   ```bash
   grep -rn -i "post" src scripts test db docs
   ```

   `npm run check`가 타입 · 층 · 예시 데이터 · openapi를 함께 비교합니다.

## 쓰지 않는 예시 지우기 — albums · photos

- 모델 `album.ts` · `photo.ts`와 `index.ts` · `policies.ts`의 줄
- `db/schema.sql`의 두 표, `scripts/seed-sql.ts` · `data.ts`의 행 · `COLUMN_RULES`
- 서버 — sequelize 모델 · 저장소 셋(contracts · sequelize · memory) · `services/albums.ts` · `photos.ts` · `controllers/albums.ts` · `photos.ts` · 두 index · `pages.ts`의 `album`
- 주소 — `src/app/api/albums` · `src/app/api/photos`, openapi.json의 paths · schemas · `INPUT_SCHEMAS`
- 화면 — `src/features/albums` · `photos`, `src/app/albums`, `paths.ts` · `providers.tsx` · 머리말 · sitemap · 첫 화면
- 시험 — `test/http/resources.test.ts`의 앨범 · 사진
- 이미 있는 DB는 `DROP TABLE photos;` 다음 `DROP TABLE albums;`(사진이 앨범을 가리키므로 사진 먼저)

## 앱 이름

- `src/shared/config/app.ts` — `SITE_NAME` · `SITE_DESCRIPTION` · `SESSION_COOKIE`(바꾸면 로그인한 사람은 다시 로그인)
- `package.json`의 `name`, `.env.local` · Vercel의 `APP_NAME`(Redis 키 앞말 — 한 Redis를 다른 서비스와 나눠 쓸 때 겹치지 않게), `src/server/config/env.ts`의 기본값
- README 제목, `db/schema.sql` 주석의 데이터베이스 이름
