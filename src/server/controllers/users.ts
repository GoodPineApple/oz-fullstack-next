import "server-only";
import { parsePatch } from "@/shared/lib/fields";
import { json, type Handler } from "../lib/http";
import { readJson } from "../middlewares/readJson";
import type { RequireAuth } from "../middlewares/requireAuth";
import { profileFields } from "../models";
import type { UsersService } from "../services";
import { idParam } from "./params";

/** /api/users — 누구나 읽음, 프로필은 나만 고침 */
export interface UsersController {
  list: Handler;
  get: Handler;
  update: Handler;
}

const NOT_FOUND = "사용자를 찾을 수 없습니다";

export function createUsersController({ users, requireAuth }: { users: UsersService; requireAuth: RequireAuth }): UsersController {
  return {
    list: async () => json(await users.list()),
    get: async (_request, context) => json(await users.get(await idParam(context, NOT_FOUND))),
    // PATCH /api/users/:id — { name }
    update: async (request, context) => {
      const user = await requireAuth(request);
      const id = await idParam(context, NOT_FOUND);
      const patch = parsePatch(profileFields, await readJson(request), ["name"]);
      return json(await users.update(user, id, patch));
    },
  };
}
