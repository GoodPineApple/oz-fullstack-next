/** 어떤 오류든 화면에 보일 문장 하나로 — store가 씁니다 */
export function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "알 수 없는 오류가 났습니다.";
}
