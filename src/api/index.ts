import type { Api } from "./contracts";
import { createHttpApi } from "./http";

/**
 * 화면 쪽 데이터 조회부 — 구현을 고르는 곳은 여기 하나. 앱의 나머지(features · app의 화면)는 Api 계약만 압니다.
 * 이 저장소의 구현은 http 하나 : 같은 앱의 서버(/api)를 부릅니다. 서버가 DB 값이 없으면 메모리의 예시 데이터로 대답하므로
 * 화면 쪽에는 따로 메모리 구현을 두지 않습니다(docs/ARCHITECTURE.md 「모드」).
 */
export const api: Api = createHttpApi();

export { ApiError } from "./errors";
export type * from "./contracts";
