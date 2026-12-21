import { handle } from "@/server/handle";

// /api/photos/[id] — controller를 고르기만 합니다(요청 로그 · 준비 확인 · 요청 제한 · 오류 처리는 handle, 일은 src/server/controllers)
export const GET = handle((c) => c.photos.get);
export const PATCH = handle((c) => c.photos.update);
export const DELETE = handle((c) => c.photos.remove);
