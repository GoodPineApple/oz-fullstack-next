import "server-only";
import type { ServerEnv } from "../config/env";
import type { SessionCookie } from "../lib/cookies";
import type { Handler } from "../lib/http";
import { notFoundHandler } from "../middlewares/notFound";
import type { RateLimits } from "../middlewares/rateLimit";
import type { RequireAuth } from "../middlewares/requireAuth";
import type { Services } from "../services";
import { createAlbumsController, type AlbumsController } from "./albums";
import { createAuthController, type AuthController } from "./auth";
import { createCommentsController, type CommentsController } from "./comments";
import { createDocsController, type DocsController } from "./docs";
import { createHealthController, type HealthController } from "./health";
import { createPhotosController, type PhotosController } from "./photos";
import { createPostsController, type PostsController } from "./posts";
import { createUsersController, type UsersController } from "./users";

export { createDocsController, type DocsController } from "./docs";

/**
 * controllers — HTTP 일(요청에서 값 꺼내기 · 입력 확인 · service 부르기 · { data } 응답 · 상태 코드).
 * 표준 Request를 받아 표준 Response를 돌려줍니다 — Next.js를 import하지 않아 node --test로 그대로 부를 수 있음.
 * 저장소 · Sequelize · Redis를 모릅니다(npm run check가 막음).
 */
export interface Controllers {
  auth: AuthController;
  users: UsersController;
  posts: PostsController;
  comments: CommentsController;
  albums: AlbumsController;
  photos: PhotosController;
  health: HealthController;
  docs: DocsController;
  notFound: Handler;
}

export interface ControllersDeps {
  env: Pick<ServerEnv, "mode" | "missing">;
  services: Services;
  requireAuth: RequireAuth;
  cookie: SessionCookie;
  rateLimits: RateLimits;
}

export function createControllers({ env, services, requireAuth, cookie, rateLimits }: ControllersDeps): Controllers {
  const auth = createAuthController({ auth: services.auth, requireAuth, cookie });
  return {
    // 로그인만 요청 제한을 하나 더 — 실패한 로그인만 셈(DAY 57의 loginLimiter)
    auth: { ...auth, login: rateLimits.login(auth.login) },
    users: createUsersController({ users: services.users, requireAuth }),
    posts: createPostsController({ posts: services.posts, requireAuth }),
    comments: createCommentsController({ comments: services.comments, requireAuth }),
    albums: createAlbumsController({ albums: services.albums, requireAuth }),
    photos: createPhotosController({ photos: services.photos, requireAuth }),
    health: createHealthController(env),
    docs: createDocsController(),
    notFound: notFoundHandler,
  };
}
