import { handle } from "@/server/handle";

// 없는 /api 주소 — 어느 메서드든 404 { error: { message: "없는 주소입니다" } }(위의 주소 폴더가 먼저 맞으면 여기로 오지 않음)
const notFound = handle((c) => c.notFound);

export const GET = notFound;
export const POST = notFound;
export const PUT = notFound;
export const PATCH = notFound;
export const DELETE = notFound;
