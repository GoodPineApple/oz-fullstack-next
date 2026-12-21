import { email, newPassword, required, text, type FieldRules } from "@/shared/lib/fields";
import { byText, type Comparator } from "@/shared/lib/sort";
import type { Id } from "./entity";

/** 역할 — 관리자는 남의 글 · 댓글 · 앨범 · 사진을 지울 수 있음(policies.ts). 바꾸는 API는 없고 SQL로만 */
export const ROLES = ["user", "admin"] as const;
export type Role = (typeof ROLES)[number];

/** 사람 — JSONPlaceholder의 users처럼 누구나 보는 프로필(이메일 · 역할은 넣지 않음) */
export interface User {
  id: Id;
  name: string;
  username: string;
}

/** 로그인한 나 — GET /api/auth/me. 이메일 · 역할은 본인만 봄 */
export interface Me extends User {
  email: string;
  role: Role;
}

export interface SignUpInput {
  name: string;
  email: string;
  password: string;
}

export interface SignInInput {
  email: string;
  password: string;
}

/** 내 프로필 고치기 — PATCH /api/users/:id(나만) */
export interface ProfileInput {
  name: string;
}

export const signUpFields: FieldRules<SignUpInput> = {
  name: text("이름", 50),
  email: email(),
  password: newPassword(),
};

// 로그인할 때는 비밀번호 규칙을 알려 주지 않음 — 틀리면 「이메일 또는 비밀번호가 맞지 않습니다」
export const signInFields: FieldRules<SignInInput> = {
  email: email(),
  password: required("비밀번호"),
};

export const profileFields: FieldRules<ProfileInput> = {
  name: signUpFields.name,
};

/** username 최대 글자 수 — db/schema.sql의 users.username VARCHAR(30) */
export const USERNAME_MAX_LENGTH = 30;

/** 사람 목록 차례 — 이름 가나다 */
export const userOrder: Comparator<User> = byText("name");

/** 아이디(username) — 이메일의 @ 앞(소문자, 30자까지). 겹칠 수 있는 표시용 이름 */
export function usernameFromEmail(address: string): string {
  return address.split("@")[0].toLowerCase().slice(0, USERNAME_MAX_LENGTH);
}
