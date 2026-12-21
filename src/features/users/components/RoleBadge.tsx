import type { Role } from "@/models";
import { Badge } from "@/shared/ui";

const LABELS: Record<Role, string> = { admin: "관리자", user: "회원" };

/** 역할 표시 — 「관리자」 · 「회원」 */
export function RoleBadge({ role }: { role: Role }) {
  return <Badge variant={role === "admin" ? "default" : "outline"}>{LABELS[role]}</Badge>;
}
