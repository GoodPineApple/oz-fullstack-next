"use client";

import { useParams, useRouter } from "next/navigation";
import { AlbumTitleForm, useAlbum, useAlbumMutations } from "@/features/albums";
import { useCurrentUser } from "@/features/auth";
import { PhotoForm, PhotoGrid, usePhotoList, usePhotoMutations } from "@/features/photos";
import { UserName, useUserLookup } from "@/features/users";
import { can, type Album, type Photo } from "@/models";
import { NotFoundView } from "@/app/_components/NotFoundView";
import { paths } from "@/shared/config/paths";
import { AsyncContent, Button, EmptyState, ErrorAlert, Page, Section } from "@/shared/ui";

/** /albums/[id] — 앨범 하나와 사진. 앨범 주인은 사진을 더하고 지우고, 이름을 고치거나 앨범을 지움 */
export function AlbumScreen() {
  const { id } = useParams<{ id: string }>();
  const album = useAlbum(Number(id));

  return (
    <AsyncContent state={album} empty={<NotFoundView />}>
      {(item) => <AlbumView album={item} />}
    </AsyncContent>
  );
}

function AlbumView({ album }: { album: Album }) {
  const user = useCurrentUser();
  const ownerOf = useUserLookup();
  // 단추를 보일지 — 서버의 services와 같은 규칙(src/models/policies.ts)
  const isOwner = user !== null && can.addPhoto(user, album);
  const canDeletePhoto = (photo: Photo) => user !== null && can.deletePhoto(user, photo);
  const canDeleteAlbum = user !== null && can.deleteAlbum(user, album);
  const photos = usePhotoList(album.id);
  const photoMutations = usePhotoMutations();

  return (
    <Page
      back={{ href: paths.albums(), label: "앨범 목록" }}
      title={album.title}
      description={
        <>
          <UserName user={ownerOf(album.userId)} /> · 사진 {photos.data.length}
        </>
      }
    >
      <AsyncContent state={photos} empty={<EmptyState title="아직 사진이 없습니다." />}>
        {(items) => (
          <PhotoGrid
            photos={items}
            canDelete={canDeletePhoto}
            onDelete={(photo) => void photoMutations.remove(photo.id)}
          />
        )}
      </AsyncContent>

      <ErrorAlert message={photoMutations.error} />
      {(isOwner || canDeleteAlbum) && (
        <Section title="앨범 관리" className="border-t pt-6">
          {isOwner && (
            <PhotoForm
              pending={photoMutations.saving}
              onSubmit={async (values) => (await photoMutations.create({ albumId: album.id, ...values })) !== null}
            />
          )}
          <AlbumSettings album={album} canRename={isOwner} />
        </Section>
      )}
    </Page>
  );
}

/** 앨범 이름 고치기(만든 사람) · 앨범 지우기(만든 사람 · 관리자) */
function AlbumSettings({ album, canRename }: { album: Album; canRename: boolean }) {
  const router = useRouter();
  const { update, remove, saving, error } = useAlbumMutations();

  async function handleDelete() {
    if (!window.confirm("이 앨범과 담긴 사진을 지울까요? 되돌릴 수 없습니다.")) return;
    if (await remove(album.id)) router.push(paths.me());
  }

  return (
    <>
      <ErrorAlert message={error} />
      {canRename && (
        <AlbumTitleForm
          key={album.title}
          label="앨범 이름"
          initial={album.title}
          submitLabel="이름 고치기"
          pending={saving}
          onSubmit={async (title) => (await update(album.id, { title })) !== null}
        />
      )}
      <Button variant="destructive" disabled={saving} onClick={handleDelete}>
        앨범 지우기
      </Button>
    </>
  );
}
