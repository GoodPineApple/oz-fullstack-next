// services — 캐시(글 하나 · 목록), 세션 TTL, 요청 제한 창. memory 구현에 시계를 넣어 시간을 앞으로 보냄
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { readServerEnv } from "@/server/config/env";
import { createContainer } from "@/server/container";
import { seedMemoryDatabase } from "@/server/db/seed/memory";
import { createMemoryKeyValue, createMemoryRateLimiter } from "@/server/infra/memory";
import { HttpError } from "@/server/lib/httpError";
import { createLogger } from "@/server/lib/logger";

function setup(source: Record<string, string> = {}) {
  let now = Date.now();
  const kv = createMemoryKeyValue(() => now);
  const memoryDatabase = seedMemoryDatabase();
  const container = createContainer(readServerEnv(source, "test"), { logger: createLogger("silent"), memoryDatabase, memoryKeyValue: kv });
  return { ...container, memoryDatabase, kv, later: (seconds: number) => (now += seconds * 1000) };
}

const status = (error: unknown) => (error instanceof HttpError ? error.status : null);

/** 저장소를 거치지 않고 표의 한 줄을 바꿈 — 다른 서버가 DB를 바꾼 것처럼 */
function changeRow<T extends { id: number }>(table: { rows: T[] }, id: number, patch: Partial<T>) {
  const index = table.rows.findIndex((row) => row.id === id);
  assert.notEqual(index, -1);
  table.rows[index] = { ...table.rows[index], ...patch };
}

describe("캐시", () => {
  test("글 하나는 캐시에서 읽고(TTL 동안), 서비스로 고치면 지움", async () => {
    const { services, memoryDatabase, later } = setup();
    assert.equal((await services.posts.get(2)).title, "첫 글");
    // 다른 서버가 DB를 바꾼 것처럼 저장소 밖에서 바꿈 — 캐시가 살아 있는 동안은 옛 값
    changeRow(memoryDatabase.posts, 2, { title: "밖에서 바꿈" });
    assert.equal((await services.posts.get(2)).title, "첫 글");
    later(61); // CACHE_TTL_SECONDS 60 지남
    assert.equal((await services.posts.get(2)).title, "밖에서 바꿈");

    const sky = { id: 2, sid: "test" };
    await services.posts.update(sky, 2, { title: "서비스로 고침" });
    assert.equal((await services.posts.get(2)).title, "서비스로 고침");
  });

  test("CACHE_TTL_SECONDS=0이면 캐시를 쓰지 않음", async () => {
    const { services, memoryDatabase } = setup({ CACHE_TTL_SECONDS: "0" });
    await services.posts.list();
    changeRow(memoryDatabase.posts, 1, { title: "바로 보임" });
    assert.equal((await services.posts.list()).find((post) => post.id === 1)?.title, "바로 보임");
  });
});

describe("세션", () => {
  test("SESSION_TTL_SECONDS가 지나면 세션 키가 사라져 401", async () => {
    const { services, later } = setup();
    const { token } = await services.auth.login({ email: "sky@example.com", password: "sky12345" });
    const user = await services.auth.authenticate(token);
    assert.equal(user.id, 2);
    later(3601);
    await assert.rejects(services.auth.authenticate(token), (error) => status(error) === 401);
  });

  test("지워진 사람의 세션은 401로 다시 로그인", async () => {
    const { services, memoryDatabase } = setup();
    const { token } = await services.auth.login({ email: "sea@example.com", password: "sea12345" });
    const user = await services.auth.authenticate(token);
    memoryDatabase.users.rows = memoryDatabase.users.rows.filter((row) => row.id !== 3);
    await assert.rejects(services.auth.actorOf(user), (error) => status(error) === 401);
  });
});

describe("요청 제한 창(memory)", () => {
  test("창 안에서 세고, 창이 끝나면 처음부터", async () => {
    let now = 0;
    const limiter = createMemoryRateLimiter(createMemoryKeyValue(() => now), "test");
    assert.equal(await limiter.hit("ip", 60), 1);
    now += 30_000;
    assert.equal(await limiter.hit("ip", 60), 2);
    now += 29_000;
    assert.equal(await limiter.count("ip"), 2);
    now += 2_000; // 처음 센 때부터 61초
    assert.equal(await limiter.count("ip"), 0);
    assert.equal(await limiter.hit("ip", 60), 1);
  });
});
