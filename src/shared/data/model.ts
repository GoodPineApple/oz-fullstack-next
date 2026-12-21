import type { FieldRules } from "../lib/fields";
import type { Comparator } from "../lib/sort";

/**
 * 데이터 한 종류의 규칙 — models/ 파일마다 하나씩 둡니다.
 * 구현(api)은 이 규칙으로 확인하고 저장하며, store는 order로 목록 차례를 맞춥니다.
 */
export interface ModelSpec<T, Input> {
  /** 사용자가 보내는 필드와 확인 규칙 */
  readonly fields: FieldRules<Input>;
  /** 고치기로 바꿀 수 있는 필드 — 나머지(예 : 댓글의 postId)는 만들 때만 정함 */
  readonly editable: readonly (keyof Input)[];
  /** 목록 차례 */
  readonly order: Comparator<T>;
}

/** 타입을 맞춰 주기만 하는 함수 — defineModel<Post, PostInput>({ … }) */
export function defineModel<T, Input>(spec: ModelSpec<T, Input>): ModelSpec<T, Input> {
  return spec;
}
