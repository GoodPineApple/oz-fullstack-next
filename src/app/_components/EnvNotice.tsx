"use client";

import { useState } from "react";
import type { MissingEnvGroup } from "@/shared/config/env";
import { Banner } from "@/shared/ui";

interface EnvNoticeProps {
  /** 비어 있는 키가 있는 묶음 — 서버(DB · JWT · Redis, src/server/config/env.ts)와 화면(GA, src/shared/config/env.ts) */
  missing: readonly MissingEnvGroup[];
  /** 운영(next build · Vercel)인지 — 운영에서 서버 키가 비면 /api가 503 */
  production: boolean;
  /** memory 모드일 때 예시 계정(개발에서만) */
  demoAccounts: readonly { name: string; email: string; password: string; role: string }[];
}

/**
 * 비어 있는 환경 변수 알림 — 어떤 키를 빼먹었는지와, 그래서 앱이 어떻게 켜졌는지(키 이름만, 값은 보이지 않음).
 * 개발 · 배포 모두 보이고, 키를 모두 적으면 사라집니다. 「닫기」는 지금 열린 동안만 숨깁니다(새로고침하면 다시 보임).
 */
export function EnvNotice({ missing, production, demoAccounts }: EnvNoticeProps) {
  const [open, setOpen] = useState(true);
  if (!open || missing.length === 0) return null;

  return (
    <Banner
      data-testid="env-notice"
      title={`비어 있는 환경 변수가 있습니다(${production ? "운영" : "개발"}) — .env.local(배포는 Vercel의 Environment Variables)에 적으면 사라집니다`}
      onClose={() => setOpen(false)}
    >
      <ul className="space-y-0.5">
        {missing.map((group) => (
          <li key={group.group} data-env-group={group.group}>
            <span className="font-medium">{group.label}</span>
            {" — "}
            {group.keys.map((key, index) => (
              <span key={key}>
                {index > 0 && " · "}
                <code className="font-mono">{key}</code>
              </span>
            ))}
            {` → ${group.whenMissing} (${group.guide})`}
          </li>
        ))}
      </ul>
      {demoAccounts.length > 0 && (
        <p data-testid="demo-accounts">
          예시 계정 :{" "}
          {demoAccounts.map((account, index) => (
            <span key={account.email}>
              {index > 0 && " / "}
              {account.email} · {account.password}
              {account.role === "admin" && " (관리자)"}
            </span>
          ))}
        </p>
      )}
    </Banner>
  );
}
