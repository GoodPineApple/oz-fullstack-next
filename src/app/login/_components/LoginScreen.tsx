"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { AuthForm, useAuthActions, useSession } from "@/features/auth";
import { nextPathFrom, paths } from "@/shared/config/paths";
import { Page } from "@/shared/ui";

/** /login — 로그인하면 원래 가려던 곳(?next=, 없으면 /me)으로 */
export function LoginScreen() {
  const router = useRouter();
  const { user } = useSession();
  const { signIn, pending, error } = useAuthActions();

  // 로그인하면(이미 로그인한 채 열어도) 보냄 — ?next=는 이때만 읽으므로 useSearchParams(Suspense 필요) 대신 window.location
  useEffect(() => {
    if (user) router.replace(nextPathFrom(window.location.search));
  }, [user, router]);

  return (
    <Page title="로그인" className="mx-auto max-w-sm">
      <AuthForm
        mode="login"
        pending={pending}
        error={error}
        onSubmit={({ email, password }) => void signIn({ email, password })}
      />
      <p className="text-sm text-muted-foreground">
        처음이면{" "}
        <Link href={paths.signup()} className="font-medium text-foreground underline">
          회원가입
        </Link>
      </p>
    </Page>
  );
}
