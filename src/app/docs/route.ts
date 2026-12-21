import { handlePublic } from "@/server/handle";

// /docs — Swagger UI 화면(DAY 58). 문서 파일은 /api/openapi.json
export const GET = handlePublic((docs) => docs.page);
