import { handlePublic } from "@/server/handle";

// /api/openapi.json — API 문서 파일(src/server/docs/openapi.json). /docs의 Swagger UI가 읽음
export const GET = handlePublic((docs) => docs.openapi);
