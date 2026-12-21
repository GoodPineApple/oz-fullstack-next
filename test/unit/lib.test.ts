// lib — 쿠키 · 토큰 · 비밀번호 · 번호 읽기
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import jwt from "jsonwebtoken";
import { createSessionCookie } from "@/server/lib/cookies";
import { passwords } from "@/server/lib/password";
import { TokenError, createTokenSigner } from "@/server/lib/token";
import { toId } from "@/shared/lib/fields";

describe("쿠키", () => {
  const request = (cookie: string) => new Request("http://localhost/", { headers: { cookie } });

  test("운영은 Secure, 개발은 없음 · 지울 때는 Max-Age=0", () => {
    const secure = createSessionCookie({ name: "oz_session", ttlSeconds: 60, secure: true });
    assert.equal(secure.serialize("a.b.c"), "oz_session=a.b.c; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=60");
    assert.equal(secure.clear(), "oz_session=; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=0");
    const plain = createSessionCookie({ name: "oz_session", ttlSeconds: 60, secure: false });
    assert.doesNotMatch(plain.serialize("a.b.c"), /Secure/);
  });

  test("여러 쿠키 가운데 이름이 같은 것만 읽음", () => {
    const cookie = createSessionCookie({ name: "oz_session", ttlSeconds: 60, secure: false });
    assert.equal(cookie.read(request("theme=dark; oz_session=t.o.k; other=1")), "t.o.k");
    assert.equal(cookie.read(request("oz_session_old=x")), null);
    assert.equal(cookie.read(request("oz_session=")), null);
    assert.equal(cookie.read(new Request("http://localhost/")), null);
  });
});

describe("토큰", () => {
  test("서명 → 확인하면 { id, sid }만", () => {
    const tokens = createTokenSigner("secret", 60);
    assert.deepEqual(tokens.verify(tokens.sign({ id: 3, sid: "s-1" })), { id: 3, sid: "s-1" });
  });

  test("만료 · 다른 비밀값 · 다른 알고리즘 · 모양이 다른 payload는 TokenError", () => {
    const tokens = createTokenSigner("secret", 60);
    const expired = jwt.sign({ id: 1, sid: "s", exp: Math.floor(Date.now() / 1000) - 10 }, "secret", { algorithm: "HS256" });
    assert.throws(() => tokens.verify(expired), (error: unknown) => error instanceof TokenError && error.reason === "expired" && error.message === "토큰이 만료되었습니다");
    const otherSecret = createTokenSigner("other", 60).sign({ id: 1, sid: "s" });
    assert.throws(() => tokens.verify(otherSecret), (error: unknown) => error instanceof TokenError && error.reason === "invalid");
    const hs512 = jwt.sign({ id: 1, sid: "s" }, "secret", { algorithm: "HS512" });
    assert.throws(() => tokens.verify(hs512), TokenError);
    const noSid = jwt.sign({ id: 1 }, "secret", { algorithm: "HS256" });
    assert.throws(() => tokens.verify(noSid), TokenError);
  });
});

describe("비밀번호", () => {
  test("해시와 비교 · 없는 사람(null)은 false", async () => {
    const hash = await passwords.hash("pass1234");
    assert.match(hash, /^\$2[aby]\$10\$.{53}$/);
    assert.equal(await passwords.verify("pass1234", hash), true);
    assert.equal(await passwords.verify("wrong", hash), false);
    assert.equal(await passwords.verify("pass1234", null), false);
  });

  test("예시 계정 해시는 늘 같은 값(seed.sql이 바뀌지 않게)", () => {
    assert.equal(passwords.hashForSeed("demo1234", "demo"), passwords.hashForSeed("demo1234", "demo"));
    assert.notEqual(passwords.hashForSeed("demo1234", "demo"), passwords.hashForSeed("demo1234", "sky"));
  });
});

describe("번호 읽기(toId)", () => {
  test("1 이상의 정수만", () => {
    assert.equal(toId("3"), 3);
    assert.equal(toId(7), 7);
    for (const value of ["0", "-1", "1.5", "abc", "", " 3", "3e2", null, undefined, 0, 2.5, Number.MAX_SAFE_INTEGER + 1]) {
      assert.equal(toId(value), null, String(value));
    }
  });
});
