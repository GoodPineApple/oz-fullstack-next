import { cn } from "@/shared/lib/utils";

interface SpinnerProps {
  label?: string;
  className?: string;
}

/** 불러오는 중 */
export function Spinner({ label = "불러오는 중…", className }: SpinnerProps) {
  return (
    <p role="status" className={cn("flex items-center gap-2 py-6 text-sm text-muted-foreground", className)}>
      <span className="size-4 animate-spin rounded-full border-2 border-border border-t-primary" aria-hidden="true" />
      {label}
    </p>
  );
}
