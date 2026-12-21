# 있는 데이터에 API 하나 더하기 — 사람 한 명의 글 수 · 앨범 수

`GET /api/users/:id/summary` → `{ "data": { "postCount": 2, "albumCount": 1 } }`을 더합니다. 표 · 저장소는 그대로 두고 service → controller → route.ts → 문서 → 시험 차례로.

## 1. 서비스 — `src/server/services/users.ts`

```ts
async summary(id) {
  const user = await users.get(id);
  if (!user) throw notFound("사용자를 찾을 수 없습니다");
  const [posts, albums] = await Promise.all([postsRepo.list({ userId: id }), albumsRepo.list({ userId: id })]);
  return { postCount: posts.length, albumCount: albums.length };
},
```

- `UsersService`에 `summary(id: Id): Promise<{ postCount: number; albumCount: number }>`
- 저장소가 더 필요하므로 `services/index.ts`에서 `createUsersService({ users: repositories.users, postsRepo: repositories.posts, albumsRepo: repositories.albums, auth })`처럼 넘김 — service는 계약(`repositories/contracts.ts`)만 앎
- 줄이 많아지면 목록을 모두 읽지 말고 저장소 계약에 `count(filter)`를 더함(아래 「저장소까지 바꿀 때」)

## 2. 컨트롤러 — `src/server/controllers/users.ts`

```ts
// GET /api/users/:id/summary
summary: async (_request, context) => json(await users.summary(await idParam(context, NOT_FOUND))),
```

`UsersController` 타입에도 `summary: Handler`.

## 3. 주소 — `src/app/api/users/[id]/summary/route.ts`

```ts
import { handle } from "@/server/handle";

export const GET = handle((c) => c.users.summary);
```

## 4. 문서 · 시험

- `src/server/docs/openapi.json`의 `paths`에 `/api/users/{id}/summary`(get — 200 · 404). 로그인 없이 부르므로 `security` 없음
- `npm run check:openapi` — route.ts와 문서의 주소 · 메서드가 같은지
- `test/http/resources.test.ts`(또는 새 파일)에 : 200과 숫자, 없는 번호 · `abc`는 404. `test/http/openapi.test.ts`가 쿠키 없이 불러 401이 아닌지도 봄

## 5. 화면에서 쓸 때

- `src/api/contracts.ts`의 계약에 함수 하나(예 : `users`를 `ReadRepository<User> & { summary(id: Id): Promise<UserSummary> }`로)
- `src/api/http/index.ts`에서 `summary: (id) => client.request("GET", \`/users/${id}/summary\`)`
- 기능의 store · 훅(`src/features/users`) → 화면(`src/app/users/[id]/_components/UserScreen.tsx`)

## 저장소까지 바꿀 때 — 예 : 글 검색 `GET /api/posts?q=`

1. 필터 타입(`src/models/post.ts`의 `PostFilter`)에 `q?: string`
2. 두 구현을 모두 — memory(`repositories/memory`)는 JavaScript로 거르고, sequelize(`repositories/sequelize`)는 `where`에 `Op.like`. 두 모드가 같은 결과인지 `npm test` · `npm run test:db`로
3. service — 캐시는 전체 목록(`posts:list`)만 쓰므로 `q`가 있으면 캐시를 건너뜀(`services/posts.ts`의 list)
4. controller — `new URL(request.url).searchParams.get("q")`, 길이 제한은 models 규칙으로
5. openapi.json의 `parameters` · 시험
