"use client";

import { useCurrentUser } from "@/features/auth";
import { PostList, usePostList } from "@/features/posts";
import { useUserLookup } from "@/features/users";
import { paths } from "@/shared/config/paths";
import { AsyncContent, ButtonLink, EmptyState, Page } from "@/shared/ui";

/** / — 글 목록(새 글이 앞) */
export function HomeScreen() {
  const posts = usePostList();
  const authorOf = useUserLookup();
  const user = useCurrentUser();

  return (
    <Page title="글" actions={user && <ButtonLink href={paths.newPost()}>새 글</ButtonLink>}>
      <AsyncContent state={posts} empty={<EmptyState title="아직 글이 없습니다." />}>
        {(items) => <PostList posts={items} authorOf={authorOf} />}
      </AsyncContent>
    </Page>
  );
}
