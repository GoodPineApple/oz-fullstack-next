"use client";

import { useEffect } from "react";
import { Button } from "@/shared/ui";

/** 화면을 그리다 난 오류(Next.js의 error.js — 화면 부품의 오류 경계) — 머리말은 그대로 두고 본문만 바꿈 */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section role="alert" className="space-y-4 py-12 text-center">
      <h1 className="text-xl font-semibold">화면을 그리지 못했습니다</h1>
      <p className="text-sm text-muted-foreground">잠시 뒤 다시 시도해 주세요.</p>
      <Button variant="outline" onClick={() => retry()}>
        다시 시도
      </Button>
    </section>
  );
}
