"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useSession } from "@/features/auth";
import { paths } from "@/shared/config/paths";
import { Spinner } from "@/shared/ui";

/**
 * 로그인해야 들어가는 화면을 감쌈(DAY 31 · 35의 PrivateRoute) — app/me/layout.tsx.
 * 로그인 상태를 읽기 전에는 기다리고, 로그인하지 않았으면 /login?next=지금 주소 로 보냄.
 * 화면만 가리는 것이고, 데이터를 막는 것은 서버(/api의 requireAuth · services의 권한)입니다. 쿠키가 아예 없으면 src/proxy.ts가 먼저 /login으로 보냅니다.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, ready } = useSession();
  const router = useRouter();

  useEffect(() => {
    // 지금 주소는 보낼 때만 읽음 — usePathname은 /me/posts/[id]/edit처럼 요청 때 정해지는 주소에서 Suspense가 필요
    if (ready && !user) router.replace(paths.login(window.location.pathname));
  }, [ready, user, router]);

  if (!ready || !user) return <Spinner label="로그인 상태를 확인하는 중…" />;
  return children;
}
