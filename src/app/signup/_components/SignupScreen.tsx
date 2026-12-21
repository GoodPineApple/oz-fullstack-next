"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { AuthForm, useAuthActions, useSession } from "@/features/auth";
import { paths } from "@/shared/config/paths";
import { Page } from "@/shared/ui";

/** /signup — 가입하면 바로 로그인된 채로 /me(api의 signUp이 가입 → 로그인을 차례로 부름) */
export function SignupScreen() {
  const router = useRouter();
  const { user } = useSession();
  const { signUp, pending, error } = useAuthActions();

  useEffect(() => {
    if (user) router.replace(paths.me());
  }, [user, router]);

  return (
    <Page title="회원가입" className="mx-auto max-w-sm">
      <AuthForm mode="signup" pending={pending} error={error} onSubmit={(values) => void signUp(values)} />
      <p className="text-sm text-muted-foreground">
        이미 가입했으면{" "}
        <Link href={paths.login()} className="font-medium text-foreground underline">
          로그인
        </Link>
      </p>
    </Page>
  );
}
