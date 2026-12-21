/**
 * npm run check:openapi — src/server/docs/openapi.json이 route.ts 목록(src/app/api)과 같은지 봅니다(npm run check에 들어 있음).
 *   ① route.ts마다 openapi.json에 같은 주소 · 메서드가 있는지, 주소의 {id}를 parameters에 적었는지
 *   ② openapi.json에만 있는 주소 · 메서드가 없는지
 *   ③ 로그인이 필요한 동작(security)에 401 응답이 있는지, 쿠키 이름이 SESSION_COOKIE와 같은지
 *      (security가 실제 동작과 같은지는 test/http/openapi.test.ts가 하나씩 불러 봄)
 *   ④ 입력 스키마의 글자 수(maxLength · minLength)가 models의 필드 규칙과 같은지
 *   ⑤ $ref가 가리키는 것이 있는지
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { albumModel, commentModel, photoModel, postModel, profileFields, signInFields, signUpFields } from "@/models";
import { SESSION_COOKIE } from "@/shared/config/app";
import type { FieldRule } from "@/shared/lib/fields";

interface Operation {
  security?: Record<string, unknown>[];
  parameters?: { name: string; in: string }[];
  responses?: Record<string, unknown>;
}
interface SchemaProperty {
  maxLength?: number;
  minLength?: number;
}

const METHODS = ["get", "post", "put", "patch", "delete"] as const;
const API_DIR = new URL("../src/app/api/", import.meta.url);
const doc = JSON.parse(readFileSync(new URL("../src/server/docs/openapi.json", import.meta.url), "utf8"));
const paths: Record<string, Record<string, unknown>> = doc.paths ?? {};
const problems: string[] = [];

/** { "$ref": "#/components/parameters/Id" } → 가리키는 것 */
function resolve<T>(node: T): T {
  const ref = (node as { $ref?: unknown }).$ref;
  if (typeof ref !== "string") return node;
  return ref
    .replace(/^#\//, "")
    .split("/")
    .reduce<unknown>((at, part) => (at as Record<string, unknown> | undefined)?.[part], doc) as T;
}

// ---- route.ts 목록 ----

interface RouteFile {
  file: string;
  /** openapi 주소 — 서버 주소(/api) 뒤 : src/app/api/posts/[id]/route.ts → /posts/{id} */
  path: string;
  methods: string[];
}

function findRoutes(dir: string): RouteFile[] {
  const found: RouteFile[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      found.push(...findRoutes(full));
    } else if (entry.name === "route.ts") {
      const folder = relative(API_DIR.pathname, dir).split("\\").join("/");
      if (folder.includes("[[...")) continue; // 없는 주소를 받는 곳(404) — 문서에 넣지 않음
      const code = readFileSync(full, "utf8");
      const methods = [...code.matchAll(/^export const (GET|POST|PUT|PATCH|DELETE) =/gm)].map((match) => match[1].toLowerCase());
      found.push({ file: `src/app/api/${folder}/route.ts`, path: `/${folder.replace(/\[(\w+)\]/g, "{$1}")}`, methods });
    }
  }
  return found;
}

const routes = findRoutes(API_DIR.pathname);

// ① route.ts → openapi.json
for (const route of routes) {
  if (route.methods.length === 0) problems.push(`${route.file} — export const GET = handle(…) 같은 줄이 없습니다`);
  const item = paths[route.path];
  for (const method of route.methods) {
    const label = `${method.toUpperCase()} ${route.path}`;
    const operation = item?.[method] as Operation | undefined;
    if (!item || !operation) {
      problems.push(`${label} — ${route.file}에 있는데 openapi.json에 없습니다`);
      continue;
    }
    const parameters = [...((item.parameters as Operation["parameters"]) ?? []), ...(operation.parameters ?? [])].map(resolve);
    for (const [, name] of route.path.matchAll(/\{(\w+)\}/g)) {
      if (!parameters.some((parameter) => parameter.in === "path" && parameter.name === name)) problems.push(`${label} — parameters에 {${name}}가 없습니다`);
    }
  }
}

// ② openapi.json → route.ts, ③ security · 401
for (const [path, item] of Object.entries(paths)) {
  for (const method of METHODS) {
    const operation = item[method] as Operation | undefined;
    if (!operation) continue;
    const label = `${method.toUpperCase()} ${path}`;
    if (!routes.some((route) => route.path === path && route.methods.includes(method))) {
      problems.push(`${label} — openapi.json에만 있고 src/app/api의 route.ts에는 없습니다`);
    }
    const secured = (operation.security ?? []).some((requirement) => "cookieAuth" in requirement);
    if (secured && !operation.responses?.["401"]) problems.push(`${label} — 로그인이 필요한 동작인데 401 응답이 없습니다`);
  }
}
const cookieName = doc.components?.securitySchemes?.cookieAuth?.name;
if (cookieName !== SESSION_COOKIE) problems.push(`securitySchemes.cookieAuth.name이 ${cookieName} — SESSION_COOKIE(${SESSION_COOKIE})와 같아야 합니다`);

// ④ 입력 스키마 ↔ 필드 규칙 — 스키마 이름, 규칙, 스키마에 있어야 할 필드(주소에서 오는 postId · albumId는 빼고)
const INPUT_SCHEMAS: [string, Record<string, FieldRule<unknown>>, readonly string[]][] = [
  ["SignUpInput", signUpFields, ["name", "email", "password"]],
  ["SignInInput", signInFields, ["email", "password"]],
  ["ProfileInput", profileFields, ["name"]],
  ["PostInput", postModel.fields, ["title", "body"]],
  ["PostPatch", postModel.fields, postModel.editable],
  ["CommentInput", commentModel.fields, ["body"]],
  ["AlbumInput", albumModel.fields, ["title"]],
  ["PhotoInput", photoModel.fields, ["title", "url"]],
  ["PhotoPatch", photoModel.fields, photoModel.editable],
];
const schemas: Record<string, { properties?: Record<string, SchemaProperty> }> = doc.components?.schemas ?? {};
for (const [name, rules, keys] of INPUT_SCHEMAS) {
  const properties = schemas[name]?.properties;
  if (!properties) {
    problems.push(`components.schemas.${name}가 없습니다`);
    continue;
  }
  for (const key of keys) {
    const rule = rules[key];
    const property = properties[key];
    if (!property) {
      problems.push(`${name}.${key} — 스키마에 없습니다`);
      continue;
    }
    if (rule.maxLength !== property.maxLength) problems.push(`${name}.${key} — maxLength ${property.maxLength}, 규칙은 ${rule.maxLength}`);
    if (rule.minLength !== undefined && rule.minLength !== property.minLength) problems.push(`${name}.${key} — minLength ${property.minLength}, 규칙은 ${rule.minLength}`);
  }
}

// ⑤ $ref
const walk = (node: unknown): void => {
  if (Array.isArray(node)) return node.forEach(walk);
  if (typeof node !== "object" || node === null) return;
  for (const [key, value] of Object.entries(node)) {
    if (key === "$ref" && typeof value === "string") {
      const target = value
        .replace(/^#\//, "")
        .split("/")
        .reduce<unknown>((at, part) => (at as Record<string, unknown> | undefined)?.[part], doc);
      if (target === undefined) problems.push(`$ref ${value}가 가리키는 것이 없습니다`);
    } else walk(value);
  }
};
walk(doc);

if (problems.length > 0) {
  console.error("openapi.json과 route.ts 목록이 다릅니다");
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}
const operations = routes.reduce((sum, route) => sum + route.methods.length, 0);
console.log(`check:openapi — route.ts ${routes.length}개(동작 ${operations}개) · 입력 스키마 ${INPUT_SCHEMAS.length}개가 openapi.json과 같습니다`);
