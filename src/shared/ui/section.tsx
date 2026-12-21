import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

interface SectionProps {
  title: ReactNode;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** 페이지 안의 묶음 — 작은 제목(h2) + 본문. 예 : 댓글, 내 앨범 */
export function Section({ title, actions, className, children }: SectionProps) {
  return (
    <section className={cn("space-y-4", className)}>
      <header className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        {actions}
      </header>
      {children}
    </section>
  );
}
