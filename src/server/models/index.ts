import "server-only";
import type { Me, Role, User } from "@/models";

/**
 * 데이터 모양 · 입력 규칙 · 권한 규칙 — 화면과 같은 한 벌(src/models)을 다시 내보내고, 서버만 아는 모양을 더합니다.
 * controllers · services · repositories는 여기서 꺼내 씁니다(import … from "../models").
 * Sequelize 모델 정의는 models/sequelize — repositories/sequelize만 씀(npm run check가 막음).
 */
export * from "@/models";

/** 서버만 아는 사람 — 비밀번호 해시까지(응답에는 toUser · toMe로 고른 칸만) */
export interface UserRecord extends Me {
  passwordHash: string;
}

/** 가입할 때 저장소에 넘기는 값 */
export interface NewUser {
  name: string;
  email: string;
  username: string;
  passwordHash: string;
  role: Role;
}

/** 누구나 보는 프로필 — 이메일 · 역할 · 해시는 빼고 */
export function toUser(record: User): User {
  return { id: record.id, name: record.name, username: record.username };
}

/** 로그인한 나 — 해시만 빼고 */
export function toMe(record: Me): Me {
  return { ...toUser(record), email: record.email, role: record.role };
}
