import "server-only";
import type { ServerEnv } from "./config/env";
import { serverEnv } from "./config/currentEnv";
import { appContainer, appLogger, reportEnv, type Container } from "./container";
import { createDocsController, type Controllers, type DocsController } from "./controllers";
import type { Handler, RouteContext } from "./lib/http";
import type { Logger } from "./lib/logger";
import { assertReady } from "./middlewares/availability";
import { clientIp } from "./middlewares/clientIp";
import { toErrorResponse } from "./middlewares/errorHandler";
import { logRequest } from "./middlewares/requestLog";
import { assertSameOrigin, requestHost } from "./middlewares/sameOrigin";

/**
 * route.ts와 controllers를 잇는 곳 — Express의 app.use(…) 차례를 함수 하나로 :
 *
 *   요청 로그 → 준비 확인(운영 503) → 같은 출처 확인(쓰기 요청) → 요청 제한(/api 전체) → controller → 오류 처리 한 곳
 *
 * route.ts는 controller를 고르기만 합니다 :  export const GET = handle((c) => c.posts.list);
 */
export type RouteHandler = (request: Request, context: RouteContext) => Promise<Response>;

interface HandleDeps {
  env: ServerEnv;
  logger: Logger;
  container: () => Container;
}

export function createHandle({ env, logger, container }: HandleDeps) {
  let reported = false;

  /** 요청에서 읽을 것을 맨 앞에서 한 번에 */
  function describe(request: Request) {
    // 요청 데이터(url · headers)는 try 밖 맨 앞에서 읽습니다 — next build가 GET 주소를 미리 그려 보는 중이면
    // Next.js가 여기서 멈추고 「요청마다 도는 주소」로 정합니다(이 신호를 아래 catch가 삼키지 않게).
    const url = new URL(request.url);
    return {
      method: request.method,
      path: url.pathname,
      selfHost: requestHost(request),
      origin: request.headers.get("origin"),
      fetchSite: request.headers.get("sec-fetch-site"),
      ip: clientIp(request),
    };
  }

  async function run(request: Request, work: (info: ReturnType<typeof describe>) => Promise<Response>): Promise<Response> {
    const info = describe(request);
    const started = Date.now();
    if (!reported) {
      reported = true;
      reportEnv(env, logger);
    }
    let response: Response;
    try {
      response = await work(info);
    } catch (error) {
      response = toErrorResponse(error, logger, info);
    }
    logRequest(logger, env.production, info, response.status, Date.now() - started);
    return response;
  }

  return {
    /** /api 주소 — 모든 단계를 거침 */
    handle(pick: (controllers: Controllers) => Handler): RouteHandler {
      return (request, context) =>
        run(request, async (info) => {
          assertReady(env);
          const app = container();
          assertSameOrigin(info);
          await app.rateLimits.api(info.ip);
          return pick(app.controllers)(request, context);
        });
    },

    /** API 문서(/docs · /api/openapi.json) — 데이터를 읽지 않아 준비 확인 · 요청 제한 없이 */
    handlePublic(pick: (docs: DocsController) => Handler): RouteHandler {
      const docs = createDocsController();
      return (request, context) => run(request, async () => pick(docs)(request, context));
    },
  };
}

const app = createHandle({ env: serverEnv, logger: appLogger, container: appContainer });

export const handle = app.handle;
export const handlePublic = app.handlePublic;
