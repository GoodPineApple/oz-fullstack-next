import type { Post, User } from "@/models";
import { PostCard } from "./PostCard";

interface PostListProps {
  posts: Post[];
  /** userId → 사람(쓴 사람 이름) */
  authorOf: (userId: number) => User | undefined;
}

/** 글 목록 */
export function PostList({ posts, authorOf }: PostListProps) {
  return (
    <ul className="space-y-3">
      {posts.map((post) => (
        <li key={post.id}>
          <PostCard post={post} author={authorOf(post.userId)} />
        </li>
      ))}
    </ul>
  );
}
