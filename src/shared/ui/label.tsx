import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/utils";

// 이름표 — shadcn/ui의 Label과 같은 모양(원본은 @radix-ui/react-label, 여기서는 그 모양의 <label>)
function Label({ className, ...props }: ComponentProps<"label">) {
  return (
    <label
      data-slot="label"
      className={cn(
        "flex items-center gap-2 text-sm leading-none font-medium select-none peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Label };
