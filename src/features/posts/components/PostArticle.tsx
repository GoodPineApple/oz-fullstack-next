import type { ReactNode } from "react";
import type { Post } from "@/models";
import { formatDate } from "@/shared/lib/format";

interface PostArticleProps {
  post: Post;
  /** 쓴 사람 자리 — 예 : <UserName user={…} /> */
  author: ReactNode;
  /** 본문 아래 — 예 : 쓴 사람에게만 「고치기」 */
  actions?: ReactNode;
}

/** 글 한 편 — 제목 · 쓴 사람 · 날짜 · 본문 */
export function PostArticle({ post, author, actions }: PostArticleProps) {
  return (
    <article className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold break-words">{post.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {author} · {formatDate(post.createdAt)}
        </p>
      </header>
      <div className="leading-7 whitespace-pre-wrap">{post.body}</div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </article>
  );
}
