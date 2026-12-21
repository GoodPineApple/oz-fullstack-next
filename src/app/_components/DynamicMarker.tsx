import { connection } from "next/server";
import { Suspense } from "react";

/**
 * 「이 페이지는 요청 때 그린다」는 표시 — 아무것도 그리지 않습니다(서버 부품).
 * generateMetadata가 주소의 값(params)을 읽는 페이지에 둡니다 — Next.js 문서 generateMetadata의 「With Cache Components」.
 * Suspense 안이라 페이지의 나머지(틀 · 불러오는 중 화면)는 그대로 미리 만들어 둡니다.
 */
export function DynamicMarker() {
  return (
    <Suspense>
      <Connection />
    </Suspense>
  );
}

async function Connection() {
  await connection();
  return null;
}
