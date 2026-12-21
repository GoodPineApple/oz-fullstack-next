/**
 * 시험용 앱 — 서버를 켜지 않고, 브라우저 대신 표준 Request를 만들어 route.ts가 부르는 것과 같은 함수를 부릅니다.
 *
 *   주소 → 함수   src/app/api의 route.ts를 읽어 「주소 폴더 + export const GET = handle((c) => c.posts.list)」 표를 만듦
 *                 (route.ts가 고른 controller를 그대로 쓰므로, route.ts를 잘못 이으면 시험이 실패)
 *   거치는 단계  src/server/handle.ts의 createHandle — 준비 확인 · 같은 출처 확인 · 요청 제한 · 오류 처리 한 곳까지 실제와 같음
 *   조립          src/server/container.ts의 createContainer — 앱마다 새 memory 표 · 세션 · 캐시
 *
 * npm test는 memory 모드. npm run test:db는 .env.test의 DB_ 값으로 database 모드(앱마다 표를 지우고 schema.sql · seed.sql을 다시 넣음).
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { readServerEnv, type ServerEnv, type ServerEnvSource } from "@/server/config/env";
import { createContainer, type Container } from "@/server/container";
import type { Controllers, DocsController } from "@/server/controllers";
import { createHandle, type RouteHandler } from "@/server/handle";
import { connectDatabase } from "@/server/infra/database";
import { createLogger } from "@/server/lib/logger";
import { resetDatabase } from "../../scripts/sql-files";

export const ORIGIN = "http://localhost:3201";

// ---- route.ts 표 ----

type Pick = { kind: "api"; path: string[] } | { kind: "public"; name: string };

interface RouteEntry {
  folder: string;
  pattern: RegExp;
  keys: string[];
  methods: Record<string, Pick>;
}

const APP_DIR = fileURLToPath(new URL("../../src/app/", import.meta.url));

/** 화살표 함수의 몸통 「c.posts.list」 · 「docs.page」 → 고르는 길 */
function parsePick(kind: "handle" | "handlePublic", body: string): Pick {
  const parts = body.split(".").slice(1);
  return kind === "handle" ? { kind: "api", path: parts } : { kind: "public", name: parts[0] };
}

function readRoute(file: string, folder: string): RouteEntry {
  const code = readFileSync(file, "utf8");
  const named = new Map<string, Pick>();
  for (const match of code.matchAll(/const (\w+) = (handle|handlePublic)\(\(\w+\) => ([\w.]+)\);/g)) {
    named.set(match[1], parsePick(match[2] as "handle" | "handlePublic", match[3]));
  }
  const methods: Record<string, Pick> = {};
  for (const match of code.matchAll(/^export const (GET|POST|PUT|PATCH|DELETE) = (?:(handle|handlePublic)\(\(\w+\) => ([\w.]+)\)|(\w+));/gm)) {
    const pick = match[2] ? parsePick(match[2] as "handle" | "handlePublic", match[3]) : named.get(match[4]);
    if (!pick) throw new Error(`${file} — ${match[1]}가 고르는 함수를 읽지 못했습니다`);
    methods[match[1]] = pick;
  }

  // 주소 폴더 → 정규식 : [id] → 한 칸, [[...path]] → 없어도 되는 나머지 전부
  const keys: string[] = [];
  let source = "";
  for (const segment of folder.split("/")) {
    const catchAll = segment.match(/^\[\[\.\.\.(\w+)\]\]$/);
    const dynamic = segment.match(/^\[(\w+)\]$/);
    if (catchAll) {
      keys.push(catchAll[1]);
      source += "(?:/(.*))?";
    } else if (dynamic) {
      keys.push(dynamic[1]);
      source += "/([^/]+)";
    } else {
      source += `/${segment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`;
    }
  }
  return { folder, pattern: new RegExp(`^${source}$`), keys, methods };
}

function findRoutes(dir: string): RouteEntry[] {
  const found: RouteEntry[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...findRoutes(full));
    else if (entry.name === "route.ts") found.push(readRoute(full, relative(APP_DIR, dir).split("\\").join("/")));
  }
  return found;
}

/** Next.js처럼 나머지를 받는 폴더([[...path]])는 맨 뒤에 */
const ROUTES = findRoutes(APP_DIR).sort((a, b) => Number(a.folder.includes("[[")) - Number(b.folder.includes("[[")));

// ---- 시험용 앱 ----

export interface TestResponse {
  status: number;
  headers: Headers;
  /** JSON이면 읽은 값, 본문이 없으면 null, 그 밖에는 글자 */
  body: any; // eslint-disable-line @typescript-eslint/no-explicit-any -- 시험에서 응답 모양을 바로 읽으려고
  text: string;
}

export interface RequestInit {
  /** 객체면 JSON으로 보냄 · 글자면 그대로 */
  body?: unknown;
  headers?: Record<string, string>;
}

export interface TestApp {
  env: ServerEnv;
  /** 쿠키 없이 한 번 */
  request(method: string, path: string, init?: RequestInit): Promise<TestResponse>;
  /** 쿠키를 기억하는 사용자 하나(브라우저 하나) */
  client(): Client;
  /** 조립된 container — services를 바로 부르는 시험용 */
  container(): Container;
}

export interface Client {
  cookie: string | null;
  request(method: string, path: string, init?: RequestInit): Promise<TestResponse>;
  get(path: string): Promise<TestResponse>;
  post(path: string, body?: unknown): Promise<TestResponse>;
  patch(path: string, body?: unknown): Promise<TestResponse>;
  delete(path: string): Promise<TestResponse>;
  /** 로그인하고 쿠키를 기억함 — 실패하면 멈춤 */
  login(email: string, password: string): Promise<TestResponse>;
}

/** 예시 계정(src/server/db/seed/data.ts) */
export const ACCOUNTS = {
  admin: { id: 1, email: "demo@example.com", password: "demo1234" },
  sky: { id: 2, email: "sky@example.com", password: "sky12345" },
  sea: { id: 3, email: "sea@example.com", password: "sea12345" },
} as const;

/** npm run test:db — .env.test의 DB_ 값(없으면 빈 묶음 → memory 모드) */
function databaseSource(): ServerEnvSource {
  const keys = ["DB_HOST", "DB_PORT", "DB_NAME", "DB_USER", "DB_PASSWORD", "DB_SSL"];
  return Object.fromEntries(keys.map((key) => [key, process.env[key]]));
}

export const usesDatabase = readServerEnv(databaseSource(), "test").database !== null;

/**
 * 앱 하나 — env를 주지 않으면 개발 모드(memory, npm run test:db면 database).
 * env를 주면 그 값만으로(운영 503 시험 등).
 */
export async function createTestApp(options: { env?: ServerEnvSource; nodeEnv?: string } = {}): Promise<TestApp> {
  const source = options.env ?? databaseSource();
  const env = readServerEnv(source, options.nodeEnv ?? "test");
  const logger = createLogger("silent");
  if (env.ready && env.database) await resetDatabase(connectDatabase(env.database, logger));

  let built: Container | undefined;
  const container = () => (built ??= createContainer(env, { logger }));
  const { handle, handlePublic } = createHandle({ env, logger, container });

  const handlers = new Map<string, RouteHandler>();
  function handlerFor(route: RouteEntry, method: string): RouteHandler {
    const key = `${method} ${route.folder}`;
    let handler = handlers.get(key);
    if (!handler) {
      const pick = route.methods[method];
      handler =
        pick.kind === "api"
          ? handle((controllers: Controllers) => pick.path.reduce<unknown>((at, part) => (at as Record<string, unknown>)[part], controllers) as never)
          : handlePublic((docs: DocsController) => docs[pick.name as keyof DocsController]);
      handlers.set(key, handler);
    }
    return handler;
  }

  async function send(method: string, path: string, init: RequestInit = {}, cookie: string | null = null): Promise<TestResponse> {
    const url = new URL(path, ORIGIN);
    const route = ROUTES.find((entry) => entry.pattern.test(url.pathname));
    if (!route) throw new Error(`${path} — 맞는 route.ts가 없습니다(Next.js는 화면 주소로 넘김)`);
    if (!route.methods[method]) return toTestResponse(new Response(null, { status: 405 }));

    const values = url.pathname.match(route.pattern)?.slice(1) ?? [];
    const params: Record<string, string | string[] | undefined> = {};
    route.keys.forEach((key, index) => {
      const value = values[index];
      params[key] = route.folder.includes(`[[...${key}]]`) ? value?.split("/") : decodeURIComponent(value);
    });

    const headers = new Headers(init.headers);
    if (cookie) headers.set("cookie", cookie);
    let body: string | undefined;
    if (init.body !== undefined) {
      body = typeof init.body === "string" ? init.body : JSON.stringify(init.body);
      if (!headers.has("content-type")) headers.set("content-type", "application/json");
    }
    const request = new Request(url, { method, headers, body });
    return toTestResponse(await handlerFor(route, method)(request, { params: Promise.resolve(params) }));
  }

  return {
    env,
    request: (method, path, init) => send(method, path, init),
    container,
    client() {
      const client: Client = {
        cookie: null,
        async request(method, path, init) {
          const response = await send(method, path, init, client.cookie);
          const setCookie = response.headers.get("set-cookie");
          if (setCookie) {
            const pair = setCookie.split(";")[0];
            client.cookie = /Max-Age=0/i.test(setCookie) ? null : pair;
          }
          return response;
        },
        get: (path) => client.request("GET", path),
        post: (path, body) => client.request("POST", path, { body: body ?? {} }),
        patch: (path, body) => client.request("PATCH", path, { body: body ?? {} }),
        delete: (path) => client.request("DELETE", path),
        async login(email, password) {
          const response = await client.post("/api/auth/login", { email, password });
          if (response.status !== 200) throw new Error(`로그인 실패 ${response.status} ${response.text}`);
          return response;
        },
      };
      return client;
    },
  };
}

async function toTestResponse(response: Response): Promise<TestResponse> {
  const text = await response.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }
  return { status: response.status, headers: response.headers, body, text };
}
