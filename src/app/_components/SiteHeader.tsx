"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { useAuthActions, useSession } from "@/features/auth";
import { SITE_NAME } from "@/shared/config/app";
import { paths } from "@/shared/config/paths";
import { cn } from "@/shared/lib/utils";
import { Button, buttonVariants } from "@/shared/ui";

/** 머리말 메뉴 — 메뉴를 더할 때 여기에 한 줄 */
const NAV = [
  { href: paths.home(), label: "글", exact: true },
  { href: paths.albums(), label: "앨범" },
  { href: paths.users(), label: "사람" },
];

/** 머리말 — 사이트 이름 · 메뉴 · 로그인 상태 */
export function SiteHeader() {
  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <Link href={paths.home()} className="text-lg font-bold">
          {SITE_NAME}
        </Link>
        {/* 지금 주소(usePathname)는 /posts/[id]처럼 요청 때 정해지는 주소에서 Suspense가 있어야 함 — 그동안은 표시 없이 */}
        <Suspense fallback={<SiteNav pathname={null} />}>
          <CurrentSiteNav />
        </Suspense>
      </div>
    </header>
  );
}

function CurrentSiteNav() {
  return <SiteNav pathname={usePathname()} />;
}

function SiteNav({ pathname }: { pathname: string | null }) {
  const { user } = useSession();
  const { signOut } = useAuthActions();

  const isActive = (href: string, exact = false) =>
    pathname !== null && (exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));

  const item = (href: string, label: string, exact?: boolean) => (
    <Link
      key={href}
      href={href}
      aria-current={isActive(href, exact) ? "page" : undefined}
      className={cn(
        buttonVariants({ variant: "ghost", size: "sm" }),
        isActive(href, exact) && "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground",
      )}
    >
      {label}
    </Link>
  );

  return (
    <nav className="flex flex-wrap items-center gap-1">
      {NAV.map((link) => item(link.href, link.label, link.exact))}
      {user ? (
        <>
          {item(paths.me(), "내 공간")}
          <Button variant="ghost" size="sm" title={user.email} onClick={() => void signOut()}>
            로그아웃
          </Button>
        </>
      ) : (
        item(paths.login(), "로그인")
      )}
    </nav>
  );
}
