import "server-only";
import { createHash } from "node:crypto";
import openapi from "../docs/openapi.json" with { type: "json" };
import type { Handler } from "../lib/http";

/**
 * API 문서(DAY 58) — GET /api/openapi.json 은 문서 파일 그대로, GET /docs 는 그 파일을 읽는 Swagger UI 화면.
 * Swagger UI는 패키지를 설치하지 않고 CDN(jsDelivr)의 swagger-ui-dist에서 판을 고정해 읽습니다.
 * integrity(SRI) 값은 그 판 파일의 sha384 — CDN의 파일이 바뀌면 브라우저가 실행하지 않습니다(docs/DECISIONS.md).
 */
export interface DocsController {
  page: Handler;
  openapi: Handler;
}

const SWAGGER_UI = {
  version: "5.36.0",
  css: "sha384-z/AtSaOHGn5MJ5auAHXUypohywlIWLBZo1jeGmhdpVIbCnFhxAH92cwdV41oyINc",
  js: "sha384-fUpRgC19yPykTqzdrUbdAg8NTiu16NEKf9U12J+IJWCg8/1mEI8f2+PEIz60Wyd+",
} as const;
const CDN = `https://cdn.jsdelivr.net/npm/swagger-ui-dist@${SWAGGER_UI.version}`;

// 화면을 띄우는 짧은 스크립트 — CSP에는 이 글자의 sha256만 허락(다른 인라인 스크립트는 실행되지 않음)
const BOOT = `window.ui = SwaggerUIBundle({ url: "/api/openapi.json", dom_id: "#swagger-ui", deepLinking: true });`;
const BOOT_HASH = `sha256-${createHash("sha256").update(BOOT).digest("base64")}`;

const HTML = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>API 문서 — ${openapi.info.title}</title>
<link rel="stylesheet" href="${CDN}/swagger-ui.css" integrity="${SWAGGER_UI.css}" crossorigin="anonymous">
</head>
<body>
<div id="swagger-ui"></div>
<script src="${CDN}/swagger-ui-bundle.js" integrity="${SWAGGER_UI.js}" crossorigin="anonymous"></script>
<script>${BOOT}</script>
</body>
</html>
`;

const CSP = [
  "default-src 'self'",
  `script-src ${CDN}/ '${BOOT_HASH}'`,
  `style-src ${CDN}/ 'unsafe-inline'`, // Swagger UI가 style 속성을 씀
  "img-src 'self' data:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
].join("; ");

export function createDocsController(): DocsController {
  return {
    page: async () =>
      new Response(HTML, {
        headers: { "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": CSP, "Cache-Control": "public, max-age=300" },
      }),
    openapi: async () => Response.json(openapi, { headers: { "Cache-Control": "public, max-age=300" } }),
  };
}
