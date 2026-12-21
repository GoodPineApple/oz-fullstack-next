import "server-only";
import { BODY_LIMIT_BYTES } from "../config/constants";
import { HttpError, httpError } from "../lib/httpError";

/**
 * 요청 본문 읽기 — express.json({ limit })의 몫(DAY 57).
 *   32kb(config/constants의 BODY_LIMIT_BYTES)를 넘으면 413 「본문이 너무 큽니다」 — Content-Length를 먼저 보고, 없거나 틀려도 읽으면서 셈
 *   JSON이 아니면 400 「JSON 형식이 올바르지 않습니다」, Content-Type이 JSON이 아니면 415
 *   본문이 비었으면 {} — 필드 확인(controllers)이 「제목은 1~100자로 …」처럼 알려 줌
 */
export async function readJson(request: Request, limitBytes = BODY_LIMIT_BYTES): Promise<unknown> {
  const length = Number(request.headers.get("content-length"));
  if (Number.isFinite(length) && length > limitBytes) throw httpError(413, "본문이 너무 큽니다");

  const text = await readText(request, limitBytes);
  if (text.trim() === "") return {};

  const type = request.headers.get("content-type") ?? "";
  if (!/^application\/(?:[\w.+-]+\+)?json\b/i.test(type)) {
    throw httpError(415, "본문은 JSON으로 보내야 합니다(Content-Type: application/json)");
  }
  try {
    return JSON.parse(text);
  } catch {
    throw httpError(400, "JSON 형식이 올바르지 않습니다");
  }
}

async function readText(request: Request, limitBytes: number): Promise<string> {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limitBytes) {
        await reader.cancel();
        throw httpError(413, "본문이 너무 큽니다");
      }
      chunks.push(value);
    }
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw httpError(400, "요청 본문을 읽을 수 없습니다", { cause: error });
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}
