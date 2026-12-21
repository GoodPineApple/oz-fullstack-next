import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/shared/lib/utils";
import { Button } from "./button";

const bannerVariants = cva("border-b px-4 py-2 text-xs", {
  variants: {
    variant: {
      warning: "border-warning-border bg-warning text-warning-foreground",
      default: "bg-muted text-foreground",
      destructive: "border-destructive/30 bg-destructive/10 text-destructive",
    },
  },
  defaultVariants: { variant: "warning" },
});

interface BannerProps extends Omit<ComponentProps<"div">, "title">, VariantProps<typeof bannerVariants> {
  /** 굵게 보이는 첫 줄 */
  title?: ReactNode;
  /** 있으면 오른쪽에 「닫기」 단추 */
  onClose?: () => void;
}

/** 화면 맨 위 띠 — 앱 전체에 걸린 상태를 알림(예 : 비어 있는 환경 변수). 이 저장소의 부품 */
export function Banner({ className, variant, title, onClose, children, ...props }: BannerProps) {
  return (
    <div role="status" className={cn(bannerVariants({ variant }), className)} {...props}>
      <div className="mx-auto flex max-w-4xl items-start gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          {title && <p className="font-semibold">{title}</p>}
          {children}
        </div>
        {onClose && (
          <Button variant="ghost" size="sm" className="-my-1 shrink-0 text-xs" onClick={onClose}>
            닫기
          </Button>
        )}
      </div>
    </div>
  );
}
