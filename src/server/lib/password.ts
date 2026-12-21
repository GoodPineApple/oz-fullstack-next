import "server-only";
import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { BCRYPT_ROUNDS } from "../config/constants";

/**
 * 비밀번호 — bcrypt 해시로 바꿔 저장하고, 로그인할 때 비교합니다(DAY 55).
 * 해시는 users.password_hash(CHAR(60))에만 두고 응답에는 넣지 않습니다.
 */

/** 없는 이메일로 로그인할 때도 같은 시간이 걸리게 비교할 해시(처음 쓸 때 한 번 만듦) */
let dummyHash: string | null = null;

export const passwords = {
  hash(plain: string): Promise<string> {
    return bcrypt.hash(plain, BCRYPT_ROUNDS);
  },

  /**
   * 비교 — hash가 null(없는 사람)이어도 같은 시간 동안 비교한 뒤 false.
   * 응답 시간으로 「가입한 이메일인지」를 알아내지 못하게 합니다.
   */
  async verify(plain: string, hash: string | null): Promise<boolean> {
    if (hash === null) {
      dummyHash ??= bcrypt.hashSync("no-such-user", BCRYPT_ROUNDS);
      await bcrypt.compare(plain, dummyHash);
      return false;
    }
    return bcrypt.compare(plain, hash);
  },

  /**
   * 예시 계정의 해시 — 같은 비밀번호 · key면 늘 같은 값(salt를 key에서 만듦).
   * npm run seed:sql을 다시 해도 db/seed.sql이 바뀌지 않게 하려는 것이라, 가입에는 쓰지 않습니다.
   */
  hashForSeed(plain: string, key: string): string {
    const alphabet = "./ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"; // bcrypt의 base64 글자
    const digest = createHash("sha256").update(`oz-fullstack-next-seed:${key}`).digest();
    const salt = Array.from(digest.subarray(0, 22), (byte) => alphabet[byte % 64]).join("");
    return bcrypt.hashSync(plain, `$2b$${BCRYPT_ROUNDS}$${salt}`);
  },
};
