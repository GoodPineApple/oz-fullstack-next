// 층 검사 — import 줄을 읽어 층의 방향과 경계를, 서버 · 브라우저 파일의 경계를, 환경 변수를 읽는 자리를 확인합니다
// (docs/ARCHITECTURE.md). 새 패키지 없이 : npm run check:layers
//
//   화면 쪽   app → (app의 _components) → features → api → models → shared      (위 층만 아래 층을 import)
//   서버 쪽   app/api의 route.ts → server/handle → controllers → services → repositories → models
//             옆 폴더 : middlewares · infra · lib · config · db · container.ts(조립)
//
import { readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const SRC = "src";

// 환경 변수 이름표 — 키 목록은 스키마 파일에서 그대로 가져옴(node --import ./scripts/alias.mjs 로 돌 때 TypeScript를 읽음)
const { ENV_KEYS } = await import("../src/shared/config/env.ts");
const { SERVER_ENV_KEYS } = await import("../src/server/config/env.ts");

/**
 * 층 이름 — src 아래 첫 폴더. 단 src/app 안에서 _components 폴더 아래는 「화면(screens)」 층,
 * src 바로 아래 파일(proxy.ts)은 app 층
 */
const ALLOWED_LAYERS = {
  app: ["app", "screens", "features", "api", "models", "shared", "server"],
  screens: ["screens", "features", "models", "shared"],
  features: ["features", "api", "models", "shared"],
  api: ["api", "models", "shared"],
  models: ["models", "shared"],
  shared: ["shared"],
  server: ["server", "models", "shared"],
};

/**
 * 서버 안의 층 — 이 자리가 import해도 되는 서버 안의 자리(src/models · src/shared/lib · src/shared/config는 모두 됨)
 *   controllers는 저장소 · Sequelize 모델 · infra 구현을 모름, services는 계약(repositories/contracts · infra/ports)만 앎
 */
const SERVER_ALLOWED = {
  handle: ["container", "controllers", "middlewares", "config", "lib"],
  pages: ["container", "services", "models", "db", "config", "lib"],
  container: ["*"],
  controllers: ["controllers", "services", "middlewares", "models", "docs", "config", "lib"],
  middlewares: ["middlewares", "services", "infra/ports", "models", "config", "lib"],
  services: ["services", "repositories/contracts", "infra/ports", "models", "config", "lib"],
  "repositories/contracts": ["models"],
  "repositories/memory": ["repositories/memory", "repositories/contracts", "models", "lib"],
  "repositories/sequelize": ["repositories/sequelize", "repositories/contracts", "models", "models/sequelize", "lib"],
  models: ["models"],
  "models/sequelize": ["models/sequelize", "models"],
  "infra/ports": [],
  infra: ["infra", "infra/ports", "config", "lib"],
  lib: ["lib", "config"],
  config: ["config"],
  db: ["db", "repositories/memory", "models", "lib"],
  docs: [],
};

/** 서버가 쓰는 화면 쪽 자리 — 순수 TypeScript만(화면 부품 · store는 안 됨) */
const SERVER_SHARED_ALLOWED = ["src/models", "src/shared/lib", "src/shared/config"];

/** 패키지 제한 — 이 패키지는 이 파일 · 폴더에서만 */
const PACKAGE_ONLY_IN = {
  sequelize: ["src/server/infra/database.ts", "src/server/models/sequelize", "src/server/repositories/sequelize"],
  mysql2: ["src/server/infra/database.ts"],
  redis: ["src/server/infra/redis.ts"],
  bcryptjs: ["src/server/lib/password.ts"],
  jsonwebtoken: ["src/server/lib/token.ts"],
  "server-only": ["src/server"],
  "@next/third-parties": ["src/app/layout.tsx", "src/shared/analytics"],
};

/** 이 폴더는 이 패키지를 쓰지 않음 */
const PACKAGE_FORBIDDEN_IN = [
  {
    // 화면 · 상태와 상관없이 도는 층
    dirs: ["src/api", "src/models", "src/shared/lib", "src/shared/config", "src/shared/analytics"],
    packages: ["react", "react-dom", "zustand", "next"],
    why: "화면 · 상태 도구",
  },
  {
    // 서버 — 표준 Request · Response만(node --test로 그대로 부를 수 있게)
    dirs: ["src/server"],
    packages: ["react", "react-dom", "zustand", "next", "express"],
    why: "화면 도구 · Next.js · Express",
  },
];

/** Next.js의 특별한 파일 — 서버에서 그려지는 파일이라 "use client"를 두지 않음(메타데이터는 서버에서만) */
const SERVER_FILES = /^(page|layout|template|not-found|default|sitemap|robots|manifest|route|opengraph-image|icon)\.(ts|tsx)$/;

/** 환경 변수 — 이름은 스키마(env.ts)에, process.env는 읽는 곳(currentEnv.ts)에서만(빠진 키 알림이 저절로 따라오게) */
const ENV_PAIRS = [
  { schema: "src/shared/config/env.ts", reader: "src/shared/config/currentEnv.ts", keys: ENV_KEYS, list: "ENV_GROUPS · OPTIONAL_ENV" },
  { schema: "src/server/config/env.ts", reader: "src/server/config/currentEnv.ts", keys: SERVER_ENV_KEYS, list: "SERVER_ENV_GROUPS · SERVER_ENV_DEFAULTS" },
];
const ENV_FILES = new Set(ENV_PAIRS.flatMap((pair) => [pair.schema, pair.reader]));
const ENV_READERS = new Set(ENV_PAIRS.map((pair) => pair.reader));
/** 화면 쪽 환경 변수 이름처럼 생긴 글자 — NEXT_PUBLIC_… · VERCEL_… */
const BROWSER_ENV_NAME = /\b(?:NEXT_PUBLIC|VERCEL)_[A-Z0-9_]+/g;
/** 서버 쪽 환경 변수 이름 — 글자("DB_HOST")나 process.env.DB_HOST 로 적은 것 */
const SERVER_ENV_NAME = new RegExp(`(["'\`])(${SERVER_ENV_KEYS.join("|")})\\1|process\\.env\\.(${SERVER_ENV_KEYS.join("|")})\\b`, "g");
/** NODE_ENV(Next.js가 정함)는 어디서나 */
const ENV_READ = /process\.env(?!\.NODE_ENV\b)/g;

// ---- 파일 읽기 ----

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(path));
    else if (/\.(ts|tsx|js|jsx|mjs)$/.test(entry.name)) out.push(path);
  }
  return out;
}

/** 주석을 빈칸으로 바꿈(글자 수 · 줄 수는 그대로) — 주석 속 예시 코드를 import로 읽지 않게 */
function stripComments(code) {
  let out = "";
  let i = 0;
  const blank = (ch) => (ch === "\n" ? "\n" : " ");
  while (i < code.length) {
    const ch = code[i];
    const next = code[i + 1];
    if (ch === "/" && next === "/") {
      // 줄 주석 — 줄 끝까지
      while (i < code.length && code[i] !== "\n") {
        out += " ";
        i += 1;
      }
    } else if (ch === "/" && next === "*") {
      // 덩어리 주석 — */까지
      const end = code.indexOf("*/", i + 2);
      const stop = end === -1 ? code.length : end + 2;
      for (; i < stop; i += 1) out += blank(code[i]);
    } else if (ch === '"' || ch === "'" || ch === "`") {
      // 글자 — 안의 // 는 주석이 아님(예 : "https://…")
      let j = i + 1;
      while (j < code.length && code[j] !== ch) j += code[j] === "\\" ? 2 : 1;
      out += code.slice(i, j + 1);
      i = j + 1;
    } else {
      out += ch;
      i += 1;
    }
  }
  return out;
}

const IMPORT =
  /(?:^|[\s;])(?:import|export)\s+(?:type\s+)?(?:[\w*{}\s,$]+?\s+from\s+)?["']([^"']+)["']|import\s*\(\s*["']([^"']+)["']\s*\)/g;

const lineAt = (code, index) => code.slice(0, index).split("\n").length;

function importsOf(code) {
  const found = [];
  for (const match of code.matchAll(IMPORT)) {
    const line = lineAt(code, match.index) + (match[0].startsWith("\n") ? 1 : 0);
    found.push({ spec: match[1] ?? match[2], line });
  }
  return found;
}

/** 파일 맨 앞(주석 뒤)이 "use client"인지 — 브라우저에서 도는 파일 */
const isClientFile = (code) => /^\s*["']use client["']/.test(code);
/** 파일 맨 앞(주석 뒤)이 import "server-only"인지 — 브라우저 파일이 import하면 빌드가 멈춤 */
const startsServerOnly = (code) => /^\s*import\s+["']server-only["']/.test(code);

// ---- 주소 풀기 ----

const toPosix = (path) => path.split("\\").join("/");

/** import 주소 → { kind: "src", path } · { kind: "package", name } · { kind: "node", name } */
function target(file, spec) {
  if (spec.startsWith("@/")) return { kind: "src", path: `${SRC}/${spec.slice(2)}` };
  if (spec.startsWith(".")) return { kind: "src", path: toPosix(relative(ROOT, resolve(dirname(file), spec))) };
  if (spec.startsWith("node:")) return { kind: "node", name: spec };
  const parts = spec.split("/");
  return { kind: "package", name: spec.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0] };
}

const isUnder = (path, dir) => path === dir || path.startsWith(`${dir}/`) || path.startsWith(`${dir}.`);
const featureOf = (path) => (isUnder(path, "src/features") ? path.split("/")[2] : null);

function layerOf(path) {
  if (!isUnder(path, SRC)) return null;
  const parts = path.split("/");
  const top = parts[1].replace(/\.(ts|tsx)$/, "");
  if (parts.length === 2 && top === "proxy") return "app"; // src/proxy.ts — Next.js가 요청마다 먼저 부르는 파일
  if (top === "app" && parts.includes("_components")) return "screens";
  return top;
}

/** 서버 안의 자리 — src/server/services/posts.ts → services, src/server/repositories/memory/table.ts → repositories/memory */
function serverAreaOf(path) {
  const rest = path.slice("src/server/".length).replace(/\.(ts|tsx|json|mjs|js)$/, "");
  const parts = rest.split("/");
  if (parts[0] === "repositories") return parts.length > 2 ? `repositories/${parts[1]}` : `repositories/${parts[1] ?? "index"}`;
  if (parts[0] === "models" && parts[1] === "sequelize") return "models/sequelize";
  if (parts[0] === "infra" && parts[1] === "ports") return "infra/ports";
  return parts[0];
}

/** 폴더를 import했거나 index 파일을 import했는지 — 기능 · api의 「공개 목록」 */
const isEntry = (path, dir) => path === dir || path === `${dir}/index` || (/\/index\.tsx?$/.test(path) && dirname(path) === dir);

// ---- 검사 ----

function check(file) {
  const from = toPosix(relative(ROOT, file));
  const fromLayer = layerOf(from);
  const problems = [];
  const report = (line, spec, why) => problems.push(`${from}:${line}  '${spec}' — ${why}`);
  const raw = readFileSync(file, "utf8");
  const code = stripComments(raw);
  const client = isClientFile(code);
  const isRouteFile = from.startsWith("src/app/") && basename(from) === "route.ts";
  const isNextServerFile = fromLayer === "app" && !client;

  // 1. 환경 변수 이름은 스키마(env.ts)와 읽는 곳(currentEnv.ts)에만 — 새 키는 docs/recipes/add-env-key.md
  if (!ENV_FILES.has(from)) {
    for (const match of code.matchAll(BROWSER_ENV_NAME)) {
      report(lineAt(code, match.index), match[0], "화면 쪽 환경 변수 이름은 src/shared/config/env.ts에만 적습니다(docs/recipes/add-env-key.md)");
    }
    for (const match of code.matchAll(SERVER_ENV_NAME)) {
      report(lineAt(code, match.index), match[0], "서버 환경 변수 이름은 src/server/config/env.ts에만 적습니다(docs/recipes/add-env-key.md)");
    }
  }

  // 2. process.env는 currentEnv.ts 두 곳에서만 — 화면 쪽은 env(@/shared/config/currentEnv), 서버는 serverEnv(config/currentEnv)
  if (!ENV_READERS.has(from)) {
    for (const match of code.matchAll(ENV_READ)) {
      report(lineAt(code, match.index), match[0], "process.env는 currentEnv.ts에서만 읽습니다(화면 src/shared/config · 서버 src/server/config)");
    }
  }

  // 3. page · layout · sitemap · route … 은 서버 파일 — "use client"를 두면 메타데이터를 못 씀
  if (from.startsWith("src/app/") && SERVER_FILES.test(basename(from)) && client) {
    report(1, '"use client"', "page · layout · sitemap · route 같은 Next.js 파일은 서버 파일입니다 — 화면은 _components의 부품에 \"use client\"");
  }

  // 4. 서버 파일은 모두 맨 앞에 import "server-only" — 브라우저 파일이 실수로 import하면 빌드가 멈추게
  if (fromLayer === "server" && !startsServerOnly(code)) {
    report(1, "server-only", '서버 파일은 첫 줄에 import "server-only"; 를 둡니다');
  }

  for (const { spec, line } of importsOf(code)) {
    const to = target(file, spec);

    if (to.kind === "node") {
      // 5. Node 내장 모듈(node:crypto …)은 서버에서만
      if (fromLayer !== "server" && !isUnder(from, "src/proxy")) {
        report(line, spec, "Node 내장 모듈은 서버(src/server)에서만 씁니다");
      }
      continue;
    }

    if (to.kind === "package") {
      const only = PACKAGE_ONLY_IN[to.name];
      if (only && !only.some((dir) => isUnder(from, dir))) {
        report(line, spec, `${to.name}는 ${only.join(" · ")}에서만 씁니다`);
      }
      for (const rule of PACKAGE_FORBIDDEN_IN) {
        if (rule.packages.includes(to.name) && rule.dirs.some((dir) => isUnder(from, dir))) {
          report(line, spec, `${rule.dirs.join(" · ")}는 ${rule.why}(${to.name})를 쓰지 않습니다`);
        }
      }
      continue;
    }

    const toLayer = layerOf(to.path);
    if (!fromLayer || !toLayer || !(fromLayer in ALLOWED_LAYERS)) continue;

    // 6. 층의 방향
    if (!ALLOWED_LAYERS[fromLayer].includes(toLayer)) {
      const why =
        toLayer === "server"
          ? "서버 코드(src/server)는 app의 서버 파일만 import합니다 — 화면은 /api를 부름(src/api)"
          : `${fromLayer}는 ${toLayer}를 import하지 않습니다(위 층 → 아래 층만)`;
      report(line, spec, why);
      continue;
    }

    // 7. 화면 쪽 → 서버 : route.ts는 @/server/handle만, 다른 서버 파일(page · layout · sitemap …)은 @/server/pages만
    if (toLayer === "server" && fromLayer !== "server") {
      if (client) {
        report(line, spec, '"use client" 파일은 서버 코드를 import하지 않습니다 — 데이터는 기능의 훅(→ src/api → /api)으로');
      } else if (isRouteFile && to.path !== "src/server/handle") {
        report(line, spec, "route.ts는 @/server/handle만 씁니다 — controller를 고르기만(일은 src/server/controllers)");
      } else if (!isRouteFile && (!isNextServerFile || to.path !== "src/server/pages")) {
        report(line, spec, "page · layout · sitemap은 @/server/pages만 씁니다(서버 데이터를 읽는 창구)");
      }
      continue;
    }

    // 8. 서버 안의 방향
    if (fromLayer === "server") {
      if (toLayer === "server") {
        const fromArea = serverAreaOf(from);
        const toArea = serverAreaOf(to.path);
        const allowed = SERVER_ALLOWED[fromArea];
        if (allowed && !allowed.includes("*") && !allowed.includes(toArea)) {
          report(line, spec, `서버의 ${fromArea}는 ${toArea}를 import하지 않습니다(docs/ARCHITECTURE.md 「층」)`);
        }
      } else if (!SERVER_SHARED_ALLOWED.some((dir) => isUnder(to.path, dir))) {
        report(line, spec, `서버는 화면 쪽에서 ${SERVER_SHARED_ALLOWED.join(" · ")}만 씁니다`);
      }
      continue;
    }

    // 9. app의 서버 파일은 기능 · 브라우저 api를 쓰지 않음 — 화면은 _components의 클라이언트 부품, 서버 데이터는 @/server/pages
    if (isNextServerFile && (toLayer === "features" || toLayer === "api")) {
      report(line, spec, "app의 서버 파일은 기능 · @/api를 쓰지 않습니다 — _components의 \"use client\" 부품이 씀");
    }

    // 10. 기능끼리는 서로 모름 — 조립은 app의 _components에서
    const fromFeature = featureOf(from);
    const toFeature = featureOf(to.path);
    if (fromFeature && toFeature && fromFeature !== toFeature) {
      report(line, spec, `기능(${fromFeature})이 다른 기능(${toFeature})을 쓰지 않습니다 — 두 기능을 함께 쓰는 곳은 app의 _components`);
    }

    // 11. 기능의 화면 부품(components)은 props만 — store · hooks · api를 부르지 않음
    if (fromFeature && from.includes("/components/")) {
      const base = `src/features/${fromFeature}`;
      if (isUnder(to.path, `${base}/store`) || isUnder(to.path, `${base}/hooks`) || toLayer === "api") {
        report(line, spec, "기능의 components는 props로만 그립니다 — 데이터는 훅을 쓰는 _components가 넘김");
      }
    }

    // 12. api 밖에서는 공개 목록(@/api)만 — 구현(http)은 index.ts가 고름
    if (toLayer === "api" && fromLayer !== "api" && !isEntry(to.path, "src/api")) {
      report(line, spec, "@/api(src/api/index.ts)만 씁니다 — 구현(http)은 index.ts가 고름");
    }

    // 13. 기능 밖에서는 기능의 공개 목록(src/features/<이름>/index.ts)만
    if (toFeature && !fromFeature && !isEntry(to.path, `src/features/${toFeature}`)) {
      report(line, spec, `기능은 공개 목록(@/features/${toFeature})으로만 씁니다`);
    }
  }
  return problems;
}

/**
 * 14. env.ts의 키와 currentEnv.ts의 줄이 같은지 — Next.js는 process.env.NEXT_PUBLIC_이름 을 글자 그대로 적은 곳만
 * 브라우저 코드에 값으로 바꿔 넣으므로(process.env[key]처럼 고르면 비어 있음) currentEnv.ts는 키마다 한 줄을 적습니다.
 * 서버 쪽도 같은 모양으로 맞춥니다.
 */
function checkEnvLists() {
  const problems = [];
  for (const { schema, reader, keys, list } of ENV_PAIRS) {
    const code = stripComments(readFileSync(join(ROOT, reader), "utf8"));
    const lines = [...code.matchAll(/\b([A-Z][A-Z0-9_]*)\s*:\s*process\.env\.([A-Z][A-Z0-9_]*)/g)];
    const read = new Set();
    for (const [, name, envName] of lines) {
      if (name !== envName) problems.push(`${reader}  ${name}: process.env.${envName} — 이름이 다릅니다`);
      read.add(name);
    }
    for (const key of keys) {
      if (!read.has(key)) problems.push(`${reader}  ${key}가 없습니다 — ${key}: process.env.${key}, 한 줄을 더합니다`);
    }
    for (const name of read) {
      if (!keys.includes(name)) problems.push(`${reader}  ${name}는 ${schema}에 없는 키입니다 — ${list}에 먼저 적습니다`);
    }
  }
  return problems;
}

const files = walk(join(ROOT, SRC));
const problems = [...files.flatMap(check), ...checkEnvLists()];

if (problems.length > 0) {
  console.error(`층 검사 실패 ${problems.length}곳\n${problems.join("\n")}`);
  process.exit(1);
}
console.log(`층 검사 통과 — 파일 ${files.length}개`);
