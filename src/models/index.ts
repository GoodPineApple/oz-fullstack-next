// 데이터 모양 · 입력 규칙 · 권한 규칙 — JSONPlaceholder처럼 사람 · 글 · 댓글 · 앨범 · 사진.
// 화면(입력 칸 maxLength · 단추를 보일지)과 서버(controllers의 입력 확인 · services의 권한 · db/schema.sql의 길이)가 같은 한 벌을 씁니다.
export * from "./album";
export * from "./comment";
export * from "./entity";
export * from "./photo";
export * from "./policies";
export * from "./post";
export * from "./user";
