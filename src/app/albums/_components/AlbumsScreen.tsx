"use client";

import { AlbumGrid, useAlbumList } from "@/features/albums";
import { useUserLookup } from "@/features/users";
import { AsyncContent, EmptyState, Page } from "@/shared/ui";

/** /albums — 앨범 목록(새 앨범이 앞) */
export function AlbumsScreen() {
  const albums = useAlbumList();
  const ownerOf = useUserLookup();

  return (
    <Page title="앨범">
      <AsyncContent state={albums} empty={<EmptyState title="아직 앨범이 없습니다." />}>
        {(items) => <AlbumGrid albums={items} ownerOf={ownerOf} />}
      </AsyncContent>
    </Page>
  );
}
