import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";
import { Label } from "./label";

interface FieldProps {
  label: string;
  /** 칸 아래 도움말 */
  hint?: ReactNode;
  /** 칸 아래 오류 문장 */
  error?: string | null;
  className?: string;
  /** <Input> · <Textarea> 같은 입력 칸 하나 */
  children: ReactNode;
}

/**
 * 이름표 + 입력 칸 + 도움말 · 오류(이 저장소의 부품 — shadcn/ui의 Label · Input을 묶음).
 * <Label>로 감싸 이름표를 누르면 칸에 들어갑니다.
 *   <Field label="제목"><Input value={title} onChange={…} /></Field>
 */
export function Field({ label, hint, error, className, children }: FieldProps) {
  return (
    <Label className={cn("block space-y-2", className)}>
      <span className="block">{label}</span>
      {children}
      {hint && <span className="block text-xs font-normal text-muted-foreground">{hint}</span>}
      {error && (
        <span role="alert" className="block text-xs font-normal text-destructive">
          {error}
        </span>
      )}
    </Label>
  );
}
