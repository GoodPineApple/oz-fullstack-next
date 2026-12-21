import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * 클래스 이름 합치기 — shadcn/ui의 cn과 같습니다(DAY 32).
 * 조건부 클래스(clsx)를 펼치고, 겹치는 Tailwind 클래스는 뒤의 것만 남깁니다(tailwind-merge).
 * 그래서 부품이 받은 className이 기본 모양을 덮어쓸 수 있습니다.
 *
 *   cn("px-4 py-2", isActive && "bg-primary", className)
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
