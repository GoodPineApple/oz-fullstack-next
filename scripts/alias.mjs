// Node로 src의 TypeScript를 바로 돌릴 때(npm test · npm run seed:sql · check:seed · check:openapi) import 주소를 Next.js처럼 풀어 줍니다.
//   「@/…」 → src 폴더(tsconfig.json의 paths와 같은 뜻), 확장자 없는 주소 → .ts · .tsx · /index.ts 차례로
//   「server-only」 → 빈 모듈 — Next.js 밖(Node의 테스트 · 스크립트)에서는 서버 파일만 도니 막을 것이 없음
// 새 패키지 없이 Node의 registerHooks로 — 사용 : node --import ./scripts/alias.mjs --test "test/**/*.test.ts"
import { existsSync, statSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const SRC = new URL("../src/", import.meta.url);
const ENDINGS = [".ts", ".tsx", "/index.ts", "/index.tsx"];
const EMPTY_MODULE = "data:text/javascript,export%20%7B%7D";

/** 파일 주소 그대로 있으면 그것, 없으면 끝을 붙여 찾음 */
function findFile(url) {
  const path = fileURLToPath(url);
  if (existsSync(path) && statSync(path).isFile()) return url.href;
  for (const ending of ENDINGS) {
    if (existsSync(path + ending)) return pathToFileURL(path + ending).href;
  }
  return null;
}

/** 이 저장소의 파일(node_modules 밖)에서 부른 것만 손댐 — 패키지 안의 require는 Node에 그대로 */
const fromProject = (parentURL) => typeof parentURL === "string" && parentURL.startsWith("file:") && !parentURL.includes("/node_modules/");

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only") return { url: EMPTY_MODULE, shortCircuit: true };
    if (specifier.startsWith("@/")) {
      return nextResolve(findFile(new URL(specifier.slice(2), SRC)) ?? specifier, context);
    }
    if (/^\.\.?\//.test(specifier) && fromProject(context.parentURL)) {
      const target = new URL(specifier, context.parentURL);
      const path = fileURLToPath(target);
      // 확장자까지 적은 주소는 그대로, 끝이 빠진 주소만 .ts · /index.ts를 붙여 찾음
      if (!(existsSync(path) && statSync(path).isFile())) {
        const found = findFile(target);
        if (found) return nextResolve(found, context);
      }
    }
    return nextResolve(specifier, context);
  },
});
