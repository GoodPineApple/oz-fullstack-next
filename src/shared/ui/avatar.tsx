import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/shared/lib/utils";

/**
 * 사람 동그라미 — 이름의 첫 글자. shadcn/ui의 Avatar(사진 · Radix)를 쓰지 않고 그 모양만 따른 이 저장소의 부품입니다.
 * 프로필 사진을 넣고 싶으면 npx shadcn add avatar.
 */
const avatarVariants = cva(
  "inline-flex shrink-0 items-center justify-center rounded-full bg-muted font-semibold text-muted-foreground select-none",
  {
    variants: { size: { sm: "size-7 text-xs", default: "size-10 text-sm" } },
    defaultVariants: { size: "default" },
  },
);

interface AvatarProps extends VariantProps<typeof avatarVariants> {
  name: string;
  className?: string;
}

function Avatar({ name, size, className }: AvatarProps) {
  return (
    <span data-slot="avatar" className={cn(avatarVariants({ size }), className)} aria-hidden="true">
      {name.trim().charAt(0) || "?"}
    </span>
  );
}

export { Avatar };
