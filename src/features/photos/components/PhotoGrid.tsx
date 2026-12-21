import type { Photo } from "@/models";
import { PhotoCard } from "./PhotoCard";

interface PhotoGridProps {
  photos: Photo[];
  /** 이 사진을 지울 수 있는지 — 올린 사람 · 관리자(없으면 아무것도 지우지 않음) */
  canDelete?: (photo: Photo) => boolean;
  onDelete?: (photo: Photo) => void;
}

/** 사진 격자 */
export function PhotoGrid({ photos, canDelete, onDelete }: PhotoGridProps) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {photos.map((photo) => (
        <li key={photo.id}>
          <PhotoCard photo={photo} onDelete={onDelete && canDelete?.(photo) ? () => onDelete(photo) : undefined} />
        </li>
      ))}
    </ul>
  );
}
