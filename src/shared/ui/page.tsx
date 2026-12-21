import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

interface PageProps {
  title?: ReactNode;
  description?: ReactNode;
  /** 제목 오른쪽 — 예 : 「새 글」 버튼 */
  actions?: ReactNode;
  /** 제목 위 「← 글 목록」 */
  back?: { href: string; label: string };
  className?: string;
  children: ReactNode;
}

/** 페이지 한 장의 틀 — 모든 화면이 같은 자리에 제목 · 버튼 · 본문을 둠(이 저장소의 부품) */
export function Page({ title, description, actions, back, className, children }: PageProps) {
  return (
    <section className={cn("space-y-6", className)}>
      {back && (
        <Link href={back.href} className="inline-block text-sm text-muted-foreground hover:underline">
          ← {back.label}
        </Link>
      )}
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h1 className="text-2xl font-bold break-words">{title}</h1>}
            {description && <div className="mt-1 text-sm text-muted-foreground">{description}</div>}
          </div>
          {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
        </header>
      )}
      {children}
    </section>
  );
}
