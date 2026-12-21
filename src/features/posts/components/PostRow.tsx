import type { ReactNode } from "react";
import Link from "next/link";
import type { Post } from "@/models";
import { paths } from "@/shared/config/paths";
import { formatDate } from "@/shared/lib/format";
import { Card } from "@/shared/ui";

interface PostRowProps {
  post: Post;
  /** 오른쪽 — 예 : 「고치기」 버튼 */
  actions?: ReactNode;
}

/** 글 한 줄(제목 · 날짜) — 한 사람의 글 · 내 글처럼 쓴 사람이 정해진 목록에서 */
export function PostRow({ post, actions }: PostRowProps) {
  return (
    <Card className="flex-row items-center justify-between gap-4 px-5 py-4">
      <div className="min-w-0">
        <Link href={paths.post(post.id)} className="block truncate font-semibold hover:underline">
          {post.title}
        </Link>
        <p className="mt-1 text-xs text-muted-foreground">{formatDate(post.createdAt)}</p>
      </div>
      {actions}
    </Card>
  );
}
