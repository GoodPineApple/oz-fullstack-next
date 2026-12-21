"use client";

import { useParams } from "next/navigation";
import { AlbumGrid, useAlbumList } from "@/features/albums";
import { PostRow, usePostList } from "@/features/posts";
import { useUser } from "@/features/users";
import type { User } from "@/models";
import { NotFoundView } from "@/app/_components/NotFoundView";
import { AsyncContent, Avatar, EmptyState, Page, Section } from "@/shared/ui";

/** /users/[id] — 한 사람의 글과 앨범(JSONPlaceholder의 /users/:id/posts · /users/:id/albums) */
export function UserScreen() {
  const { id } = useParams<{ id: string }>();
  const user = useUser(Number(id));

  return (
    <AsyncContent state={user} empty={<NotFoundView />}>
      {(item) => <UserView user={item} />}
    </AsyncContent>
  );
}

function UserView({ user }: { user: User }) {
  const posts = usePostList({ userId: user.id });
  const albums = useAlbumList({ userId: user.id });

  return (
    <Page
      title={
        <span className="flex items-center gap-3">
          <Avatar name={user.name} />
          {user.name}
        </span>
      }
      description={`@${user.username}`}
    >
      <Section title={`글 ${posts.data.length}`}>
        <AsyncContent state={posts} empty={<EmptyState title="아직 쓴 글이 없습니다." />}>
          {(items) => (
            <ul className="space-y-2">
              {items.map((post) => (
                <li key={post.id}>
                  <PostRow post={post} />
                </li>
              ))}
            </ul>
          )}
        </AsyncContent>
      </Section>

      <Section title={`앨범 ${albums.data.length}`}>
        <AsyncContent state={albums} empty={<EmptyState title="아직 앨범이 없습니다." />}>
          {(items) => <AlbumGrid albums={items} />}
        </AsyncContent>
      </Section>
    </Page>
  );
}
