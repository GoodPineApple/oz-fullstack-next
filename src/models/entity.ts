/** 데이터 번호 — MySQL의 INT AUTO_INCREMENT(1부터) */
export type Id = number;

/** 사람이 만드는 데이터의 공통 필드 — 글 · 댓글 · 앨범 · 사진(JSONPlaceholder의 필드에 userId · createdAt · updatedAt) */
export interface Entity {
  id: Id;
  /** 만든 사람(users의 id) — 서버가 로그인한 사람으로 채움(본문의 userId는 버림) */
  userId: Id;
  /** 만든 때 · 고친 때 — ISO 날짜 글자(예 : 2026-12-23T09:00:00.000Z). DB는 표의 created_at · updated_at */
  createdAt: string;
  updatedAt: string;
}
