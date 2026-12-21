"use client";

import { useParams, useRouter } from "next/navigation";
import { LoginPrompt, useCurrentUser } from "@/features/auth";
import { CommentForm, CommentList, useCommentList, useCommentMutations } from "@/features/comments";
import { PostArticle, usePost, usePostMutations } from "@/features/posts";
import { UserName, useUserLookup } from "@/features/users";
import { can, type Comment, type Post } from "@/models";
import { paths } from "@/shared/config/paths";
import { AsyncContent, Button, ButtonLink, EmptyState, ErrorAlert, Page, Section } from "@/shared/ui";
import { NotFoundView } from "@/app/_components/NotFoundView";

/** /posts/[id] — 글 하나와 댓글 */
export function PostScreen() {
  const { id } = useParams<{ id: string }>();
  const post = usePost(Number(id));

  return (
    <AsyncContent state={post} empty={<NotFoundView />}>
      {(item) => <PostView post={item} />}
    </AsyncContent>
  );
}

function PostView({ post }: { post: Post }) {
  const user = useCurrentUser();
  const router = useRouter();
  const authorOf = useUserLookup();
  const postActions = usePostMutations();
  const comments = useCommentList(post.id);
  const { create, remove, saving, error } = useCommentMutations();

  // 단추를 보일지 — 서버의 services와 같은 규칙(src/models/policies.ts). 막는 것은 서버
  // 고치기는 쓴 사람만, 지우기는 쓴 사람 · 관리자
  const canEdit = user !== null && can.updatePost(user, post);
  const canDeletePost = user !== null && can.deletePost(user, post);
  const canDelete = (comment: Comment) => user !== null && can.deleteComment(user, comment, post);

  async function deletePost() {
    if (!window.confirm("이 글과 댓글을 지울까요? 되돌릴 수 없습니다.")) return;
    if (await postActions.remove(post.id)) router.push(paths.home());
  }

  return (
    <Page back={{ href: paths.home(), label: "글 목록" }}>
      <PostArticle
        post={post}
        author={<UserName user={authorOf(post.userId)} />}
        actions={
          (canEdit || canDeletePost) && (
            <>
              {canEdit && (
                <ButtonLink variant="outline" href={paths.editPost(post.id)}>
                  고치기
                </ButtonLink>
              )}
              {canDeletePost && (
                <Button variant="destructive" disabled={postActions.saving} onClick={() => void deletePost()}>
                  지우기
                </Button>
              )}
            </>
          )
        }
      />
      <ErrorAlert message={postActions.error} />

      <Section title={`댓글 ${comments.data.length}`} className="border-t pt-6">
        <AsyncContent state={comments} empty={<EmptyState title="아직 댓글이 없습니다." />}>
          {(items) => (
            <CommentList
              comments={items}
              renderAuthor={(comment) => <UserName user={authorOf(comment.userId)} />}
              canDelete={canDelete}
              onDelete={(comment) => void remove(comment.id)}
            />
          )}
        </AsyncContent>
        <ErrorAlert message={error} />
        {user ? (
          <CommentForm
            pending={saving}
            onSubmit={async (body) => (await create({ postId: post.id, body })) !== null}
          />
        ) : (
          <LoginPrompt from={paths.post(post.id)} action="댓글을 쓸" />
        )}
      </Section>
    </Page>
  );
}
