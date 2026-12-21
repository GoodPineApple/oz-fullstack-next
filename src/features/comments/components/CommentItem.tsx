import type { ReactNode } from "react";
import type { Comment } from "@/models";
import { formatDate } from "@/shared/lib/format";
import { Button } from "@/shared/ui";

interface CommentItemProps {
  comment: Comment;
  /** 쓴 사람 자리 — 예 : <UserName user={…} /> */
  author: ReactNode;
  /** 있으면 「지우기」 단추 */
  onDelete?: () => void;
}

/** 댓글 하나 */
export function CommentItem({ comment, author, onDelete }: CommentItemProps) {
  return (
    <div className="rounded-md border border-border bg-card p-4 text-sm">
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          {author} · {formatDate(comment.createdAt)}
        </span>
        {onDelete && (
          <Button variant="link" size="sm" onClick={onDelete} className="hover:text-destructive">
            지우기
          </Button>
        )}
      </div>
      <p className="mt-2 whitespace-pre-wrap">{comment.body}</p>
    </div>
  );
}
