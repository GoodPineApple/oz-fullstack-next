"use client";

import { useRouter } from "next/navigation";
import { AlbumGrid, AlbumTitleForm, useAlbumList, useAlbumMutations } from "@/features/albums";
import { useCurrentUser } from "@/features/auth";
import { PostRow, usePostList } from "@/features/posts";
import { RoleBadge } from "@/features/users";
import { paths } from "@/shared/config/paths";
import { AsyncContent, ButtonLink, EmptyState, ErrorAlert, Page, Section } from "@/shared/ui";

/** /me — 내 글 · 내 앨범, 새 앨범 만들기. 로그인해야 열림(app/me/layout.tsx) */
export function MyScreen() {
  const router = useRouter();
  const user = useCurrentUser();
  const mine = { userId: user?.id };
  const options = { enabled: Boolean(user) };
  const posts = usePostList(mine, options);
  const albums = useAlbumList(mine, options);
  const albumMutations = useAlbumMutations();

  async function handleNewAlbum(title: string) {
    const album = await albumMutations.create({ title });
    if (album) router.push(paths.album(album.id));
    return album !== null;
  }

  return (
    <Page
      title="내 공간"
      description={
        user && (
          <span className="flex items-center gap-2">
            {user.name} · {user.email} <RoleBadge role={user.role} />
          </span>
        )
      }
    >
      <Section title="내 글" actions={<ButtonLink href={paths.newPost()}>새 글</ButtonLink>}>
        <AsyncContent state={posts} empty={<EmptyState title="아직 쓴 글이 없습니다." />}>
          {(items) => (
            <ul className="space-y-3">
              {items.map((post) => (
                <li key={post.id}>
                  <PostRow
                    post={post}
                    actions={
                      <ButtonLink variant="outline" size="sm" href={paths.editPost(post.id)}>
                        고치기
                      </ButtonLink>
                    }
                  />
                </li>
              ))}
            </ul>
          )}
        </AsyncContent>
      </Section>

      <Section title="내 앨범">
        <AsyncContent state={albums} empty={<EmptyState title="아직 앨범이 없습니다." />}>
          {(items) => <AlbumGrid albums={items} />}
        </AsyncContent>
        <ErrorAlert message={albumMutations.error} />
        <AlbumTitleForm
          label="새 앨범 이름"
          submitLabel="앨범 만들기"
          pending={albumMutations.saving}
          onSubmit={handleNewAlbum}
        />
      </Section>
    </Page>
  );
}
