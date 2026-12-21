import type { Album, User } from "@/models";
import { AlbumCard } from "./AlbumCard";

interface AlbumGridProps {
  albums: Album[];
  /** 있으면 칸마다 만든 사람 이름 */
  ownerOf?: (userId: number) => User | undefined;
}

/** 앨범 격자 — 세 줄 */
export function AlbumGrid({ albums, ownerOf }: AlbumGridProps) {
  return (
    <ul className="grid gap-3 sm:grid-cols-3">
      {albums.map((album) => (
        <li key={album.id}>
          <AlbumCard album={album} owner={ownerOf?.(album.userId)} />
        </li>
      ))}
    </ul>
  );
}
