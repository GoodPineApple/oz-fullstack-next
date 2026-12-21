// API 문서 — openapi.json의 security(로그인 필요)가 실제 동작과 같은지 하나씩 불러 봄, /docs 화면의 머리
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, describe, test } from "node:test";
import { closeDatabase } from "@/server/infra/database";
import { createTestApp } from "../support/app";

after(closeDatabase);

const doc = JSON.parse(readFileSync(new URL("../../src/server/docs/openapi.json", import.meta.url), "utf8"));
const METHODS = ["get", "post", "put", "patch", "delete"];

describe("openapi.json", () => {
  test("로그인이 필요하다고 적은 동작만 쿠키 없이 401", async () => {
    const app = await createTestApp();
    const checked: string[] = [];
    for (const [path, item] of Object.entries<Record<string, { security?: unknown[] }>>(doc.paths)) {
      for (const method of METHODS) {
        const operation = item[method];
        if (!operation) continue;
        const url = `/api${path.replace("{id}", "1")}`;
        const response = await app.request(method.toUpperCase(), url, method === "get" || method === "delete" ? {} : { body: {} });
        const secured = (operation.security ?? []).length > 0;
        if (secured) assert.equal(response.status, 401, `${method.toUpperCase()} ${path} — 문서는 로그인 필요, 응답 ${response.status}`);
        else assert.notEqual(response.status, 401, `${method.toUpperCase()} ${path} — 문서는 로그인 없이, 응답 401`);
        checked.push(`${method} ${path}`);
      }
    }
    assert.equal(checked.length, 29);
  });

  test("GET /api/openapi.json — 문서 파일 그대로({ data } 없이)", async () => {
    const app = await createTestApp();
    const response = await app.request("GET", "/api/openapi.json");
    assert.equal(response.status, 200);
    assert.equal(response.body.openapi, doc.openapi);
    assert.deepEqual(Object.keys(response.body.paths), Object.keys(doc.paths));
  });
});

describe("/docs", () => {
  test("Swagger UI — 판을 고정한 CDN 파일 + integrity, CSP는 그 CDN과 띄우는 스크립트 하나만", async () => {
    const app = await createTestApp();
    const response = await app.request("GET", "/docs");
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type") ?? "", /^text\/html/);
    assert.match(response.text, /swagger-ui-dist@\d+\.\d+\.\d+\/swagger-ui-bundle\.js" integrity="sha384-[A-Za-z0-9+/=]+" crossorigin="anonymous"/);
    assert.match(response.text, /url: "\/api\/openapi\.json"/);
    const csp = response.headers.get("content-security-policy") ?? "";
    assert.match(csp, /script-src https:\/\/cdn\.jsdelivr\.net\/npm\/swagger-ui-dist@[\d.]+\/ 'sha256-[A-Za-z0-9+/=]+'/);
    assert.match(csp, /frame-ancestors 'none'/);
  });
});
