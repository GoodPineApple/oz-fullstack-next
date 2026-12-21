import "server-only";
import { forbidden, notFound } from "../lib/httpError";
import { can, type Id, type ProfileInput, type User } from "../models";
import type { UsersRepository } from "../repositories/contracts";
import type { AuthService, SessionUser } from "./auth";

export interface UsersService {
  list(): Promise<User[]>;
  get(id: Id): Promise<User>;
  /** 내 프로필 고치기 — 나만(can.updateProfile) */
  update(user: SessionUser, id: Id, patch: Partial<ProfileInput>): Promise<User>;
}

export function createUsersService({ users, auth }: { users: UsersRepository; auth: AuthService }): UsersService {
  async function get(id: Id): Promise<User> {
    const user = await users.get(id);
    if (!user) throw notFound("사용자를 찾을 수 없습니다");
    return user;
  }

  return {
    list: () => users.list(),
    get,
    async update(user, id, patch) {
      const target = await get(id);
      if (!can.updateProfile(await auth.actorOf(user), target)) throw forbidden("내 프로필만 고칠 수 있습니다");
      const updated = await users.update(id, patch, user.id);
      if (!updated) throw notFound("사용자를 찾을 수 없습니다");
      return updated;
    },
  };
}
