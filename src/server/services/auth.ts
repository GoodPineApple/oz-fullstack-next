import "server-only";
import { randomUUID } from "node:crypto";
import { conflict, notFound, unauthorized } from "../lib/httpError";
import { passwords } from "../lib/password";
import { TokenError, type TokenSigner } from "../lib/token";
import type { SessionStore } from "../infra/ports";
import { toMe, usernameFromEmail, type Actor, type Me, type SignInInput, type SignUpInput } from "../models";
import type { UsersRepository } from "../repositories/contracts";

/** 로그인한 요청의 사람 — 토큰의 { id, sid }(DAY 60의 req.user와 같음) */
export interface SessionUser {
  id: number;
  sid: string;
}

export interface AuthService {
  /** 가입 — 로그인시키지는 않음(DAY 55와 같음). 이메일이 겹치면 409 */
  signUp(input: SignUpInput): Promise<Me>;
  /** 로그인 — 세션을 만들고 토큰을 돌려줌. 쿠키에 담는 일은 controller */
  login(input: SignInInput): Promise<{ me: Me; token: string }>;
  /** 토큰 확인 — 서명 · 만료(jwt.verify) → 세션 저장소에 sid가 있는지(DAY 60의 requireAuth) */
  authenticate(token: string | null): Promise<SessionUser>;
  me(user: SessionUser): Promise<Me>;
  /** 로그아웃 — 세션 키를 지움. 같은 토큰도 바로 401 */
  logout(user: SessionUser): Promise<void>;
  /** 권한을 볼 때 쓰는 「요청한 사람」 — 역할(role)은 토큰에 넣지 않고 그때그때 읽음 */
  actorOf(user: SessionUser): Promise<Actor>;
}

export interface AuthServiceDeps {
  users: UsersRepository;
  sessions: SessionStore;
  tokens: TokenSigner;
  sessionTtlSeconds: number;
}

export function createAuthService({ users, sessions, tokens, sessionTtlSeconds }: AuthServiceDeps): AuthService {
  async function getMe(id: number): Promise<Me> {
    const me = await users.getMe(id);
    // 세션은 있는데 사람이 없음(지워진 계정) — 다시 로그인하게
    if (!me) throw unauthorized("로그인 세션이 없습니다. 다시 로그인하세요");
    return me;
  }

  return {
    async signUp(input) {
      if (await users.findByEmail(input.email)) throw conflict("이미 있는 email입니다");
      const passwordHash = await passwords.hash(input.password);
      return users.create({
        name: input.name,
        email: input.email,
        username: usernameFromEmail(input.email),
        passwordHash,
        role: "user",
      });
    },

    async login(input) {
      const record = await users.findByEmail(input.email);
      // 없는 이메일도 비밀번호를 비교하는 만큼 기다린 뒤 같은 문장 — 가입한 이메일인지 알려 주지 않음
      const ok = await passwords.verify(input.password, record?.passwordHash ?? null);
      if (!record || !ok) throw unauthorized("이메일 또는 비밀번호가 맞지 않습니다");

      const sid = randomUUID();
      await sessions.create(sid, record.id, sessionTtlSeconds);
      return { me: toMe(record), token: tokens.sign({ id: record.id, sid }) };
    },

    async authenticate(token) {
      if (!token) throw unauthorized("로그인이 필요합니다");
      let payload;
      try {
        payload = tokens.verify(token);
      } catch (error) {
        if (error instanceof TokenError) throw unauthorized(error.message);
        throw error;
      }
      // 서명이 맞아도 로그아웃(세션 키를 지움)한 토큰이면 401 — JWT만 쓸 때와 다른 점(DAY 60)
      const userId = await sessions.get(payload.sid);
      if (userId !== payload.id) throw unauthorized("로그인 세션이 없습니다. 다시 로그인하세요");
      return payload;
    },

    async me(user) {
      const me = await users.getMe(user.id);
      if (!me) throw notFound("사용자를 찾을 수 없습니다");
      return me;
    },

    async logout(user) {
      await sessions.remove(user.sid);
    },

    async actorOf(user) {
      const me = await getMe(user.id);
      return { id: me.id, role: me.role };
    },
  };
}
