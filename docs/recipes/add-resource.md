# 새 데이터 종류를 끝까지 — 할 일(todos)을 예로

JSONPlaceholder의 todos(`{ id, userId, title, completed }`)를 더하는 차례입니다. 아래 층(models)부터 서버를 끝내고 화면으로 갑니다. 한 단계를 끝낼 때마다 `npm run typecheck`가 다음에 고칠 곳을 알려 줍니다.

## 1. 모델 — `src/models/todo.ts`

```ts
import { defineModel } from "@/shared/data/model";
import { flag, text } from "@/shared/lib/fields";
import { newestFirst } from "@/shared/lib/sort";
import type { Entity } from "./entity";

export interface TodoInput {
  title: string;
  completed: boolean;
}

export interface Todo extends Entity, TodoInput {}

export type TodoFilter = Partial<Pick<Todo, "userId">>;

export const todoModel = defineModel<Todo, TodoInput>({
  fields: {
    title: text("할 일", 200),
    completed: flag("끝냄"),
  },
  editable: ["title", "completed"],
  order: newestFirst,
});
```

- `src/models/index.ts`에 `export * from "./todo";`
- 권한 — `src/models/policies.ts`의 `can`에 `updateTodo: (actor, todo) => isOwner(actor, todo)` · `deleteTodo: (actor, todo) => isOwner(actor, todo) || isAdmin(actor)`

## 2. 표 — `db/schema.sql`

posts 표를 본떠 씁니다 — 기록 열 넷(`created_at` · `created_by` · `updated_at` · `updated_by`) · 목록 인덱스 · 외래키까지.

```sql
CREATE TABLE IF NOT EXISTS todos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,  -- 만든 사람
  title VARCHAR(200) NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by INT,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by INT,
  INDEX todos_user_created (user_id, created_at),  -- ?userId= 목록
  FOREIGN KEY (user_id) REFERENCES users (id)
) DEFAULT CHARSET = utf8mb4;
```

- `scripts/seed-sql.ts`의 `COLUMN_RULES`에 `"todos.title": todoModel.fields.title.maxLength` — `npm run check:seed`가 VARCHAR(200)과 모델의 200이 같은지 봄
- 이미 있는 DB(TiDB)에는 이 `CREATE TABLE`만 SQL Editor에서 실행 — PR의 「사람이 할 일」에 적음

## 3. 서버 모델 — `src/server/models/sequelize/`

- `types.ts`에 `TodoModel`(`PostModel`처럼 `id` · `userId` · `title` · `completed` + `Audit`)
- `index.ts`의 `defineModels`에 `sequelize.define<TodoModel>("Todo", { … })` — 길이는 `todoModel.fields.title.maxLength`에서, 열 · 표 이름은 Post 정의와 같은 옵션으로. 돌려주는 객체에 `Todo`

## 4. 저장소 — 계약 · sequelize · memory

- `src/server/repositories/contracts.ts`

  ```ts
  export type NewTodo = TodoInput & { userId: Id };
  export type TodoPatch = Partial<TodoInput>;
  export type TodosRepository = Repository<Todo, NewTodo, TodoPatch, TodoFilter>;
  // Repositories에 todos: TodosRepository;
  ```

- `repositories/sequelize/index.ts` — posts 줄처럼 `todos: createSequelizeRepository<TodoModel, Todo, NewTodo, TodoPatch, TodoFilter>(Todo, toTodo, NEWEST_FIRST)`(`toTodo`는 `toPost`처럼)
- `repositories/memory/` — `database.ts`의 `MemoryDatabase`에 `todos: MemoryTable<Todo>`, `index.ts`에 `todos: createMemoryRepository<…>(db.todos, todoModel.order, now)`와 빈 표를 만드는 곳에 `todos: createTable([])`
- 예시 데이터를 넣으려면 `src/server/db/seed/data.ts` · `memory.ts`에 행, `scripts/seed-sql.ts`에 INSERT를 더하고 `npm run seed:sql`

## 5. 서비스 — `src/server/services/todos.ts`

권한(403) · 없음(404)은 여기서. HTTP · Sequelize는 모릅니다.

```ts
import "server-only";
import { can, type Id, type Todo, type TodoFilter, type TodoInput } from "../models";
import { forbidden, notFound } from "../lib/httpError";
import type { TodoPatch, TodosRepository } from "../repositories/contracts";
import type { AuthService, SessionUser } from "./auth";

export interface TodosService {
  list(filter?: TodoFilter): Promise<Todo[]>;
  get(id: Id): Promise<Todo>;
  create(user: SessionUser, input: TodoInput): Promise<Todo>;
  update(user: SessionUser, id: Id, patch: TodoPatch): Promise<Todo>;
  remove(user: SessionUser, id: Id): Promise<void>;
}

export function createTodosService({ todos, auth }: { todos: TodosRepository; auth: AuthService }): TodosService {
  async function find(id: Id): Promise<Todo> {
    const todo = await todos.get(id);
    if (!todo) throw notFound("할 일을 찾을 수 없습니다");
    return todo;
  }

  return {
    list: (filter) => todos.list(filter),
    get: find,
    create: (user, input) => todos.create({ ...input, userId: user.id }, user.id),
    async update(user, id, patch) {
      const todo = await find(id);
      if (!can.updateTodo(await auth.actorOf(user), todo)) throw forbidden("내 할 일만 고칠 수 있습니다");
      const updated = await todos.update(id, patch, user.id);
      if (!updated) throw notFound("할 일을 찾을 수 없습니다");
      return updated;
    },
    async remove(user, id) {
      const todo = await find(id);
      if (!can.deleteTodo(await auth.actorOf(user), todo)) throw forbidden("만든 사람이나 관리자만 지울 수 있습니다");
      await todos.remove(id);
    },
  };
}
```

`services/index.ts`의 `Services`에 `todos: TodosService`, `createServices`에 `todos: createTodosService({ todos: repositories.todos, auth })`, 타입 다시 내보내기 한 줄.

## 6. 컨트롤러 — `src/server/controllers/todos.ts`

`controllers/posts.ts`를 본뜹니다 — 값 꺼내기 · 입력 확인 · 상태 코드만.

```ts
create: async (request) => {
  const user = await requireAuth(request);
  const input = parseFields(todoModel.fields, await readJson(request));
  return json(await todos.create(user, input), { status: 201 });
},
update: async (request, context) => {
  const user = await requireAuth(request);
  const id = await idParam(context, NOT_FOUND);
  const patch = parsePatch(todoModel.fields, await readJson(request), todoModel.editable);
  return json(await todos.update(user, id, patch));
},
```

목록의 `?userId=`는 `idQuery(request, "userId")`, 지우기는 `noContent()`. `controllers/index.ts`의 `Controllers`에 `todos`, `createControllers`에 `todos: createTodosController({ todos: services.todos, requireAuth })`.

## 7. 주소 — route.ts

```ts
// src/app/api/todos/route.ts
import { handle } from "@/server/handle";

export const GET = handle((c) => c.todos.list);
export const POST = handle((c) => c.todos.create);
```

```ts
// src/app/api/todos/[id]/route.ts
import { handle } from "@/server/handle";

export const GET = handle((c) => c.todos.get);
export const PATCH = handle((c) => c.todos.update);
export const DELETE = handle((c) => c.todos.remove);
```

## 8. API 문서 — `src/server/docs/openapi.json`

- `paths`에 `/api/todos` · `/api/todos/{id}`(메서드마다 매개변수 · requestBody · 응답), `components.schemas`에 `Todo` · `TodoInput`(maxLength는 models와 같게)
- 로그인이 필요한 동작은 `"security": [{ "cookieAuth": [] }]`와 401 응답
- `scripts/check-openapi.ts`의 `INPUT_SCHEMAS`에 `["TodoInput", todoModel.fields, ["title", "completed"]]`
- `npm run check:openapi` — route.ts에 있는데 문서에 없는 주소 · 메서드, 다른 글자 수를 알려 줌

## 9. 시험 — `test/http/todos.test.ts`

`test/http/posts.test.ts`처럼 정상(목록 · 쓰기 201 · 고치기 · 지우기 204)과 실패(로그인 없이 401 · 남의 것 403 · 없는 번호 404 · 빈 제목 400 + fields)를 짝으로. `createTestApp()`이 새 route.ts를 저절로 읽습니다. `npm run test:db`로 MySQL에서도.

## 10. 화면

1. `src/api/contracts.ts`의 `Api`에 `todos: Repository<Todo, TodoInput, TodoFilter>;`
2. `src/api/http/index.ts`에 `todos: createHttpRepository<Todo, TodoInput, TodoFilter>(client, { path: "/todos" }),`
3. `src/features/todos/` — `store.ts`(`defineStore("todos", () => createResourceStore(api.todos, { order: todoModel.order }))` · `TodosProvider`), `hooks.ts`(`useTodoList` · `useTodo` · `useTodoMutations` — posts의 hooks.ts처럼), `components/`, `index.ts`(밖에 보일 것만)
4. `src/app/providers.tsx`의 목록에 `TodosProvider`
5. 주소 — `src/shared/config/paths.ts`에 `todos: () => "/todos"`, `src/app/todos/page.tsx`(서버 파일 — `metadata`) + `src/app/todos/_components/TodosScreen.tsx`(`"use client"`). 고치기 · 지우기 단추는 `can.updateTodo` · `can.deleteTodo`로 보일지만 정함
6. 머리말 메뉴 — `src/app/_components/SiteHeader.tsx`

## 11. 끝내기 전에

- `npm run check` 통과
- `npm run dev` → 로그인 → 할 일 더하기 · 끝냄 · 지우기, 다른 계정으로는 고치기 단추가 보이지 않는지, curl로 남의 것을 고치면 403인지
- `docs/PRODUCT.md` 「데이터」 · 「누가 무엇을 할 수 있나」 표
