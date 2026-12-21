import type { Photo } from "@/models";
import { Button } from "@/shared/ui";

interface PhotoCardProps {
  photo: Photo;
  /** 있으면 「지우기」 단추 — 앨범 주인에게만 */
  onDelete?: () => void;
}

/** 사진 한 장 — 누르면 원본 주소를 새 탭으로 */
export function PhotoCard({ photo, onDelete }: PhotoCardProps) {
  return (
    <figure className="overflow-hidden rounded-xl border bg-card">
      <a href={photo.url} target="_blank" rel="noreferrer">
        {/* 사진 주소는 사람마다 다른 사이트라 next/image(images.remotePatterns에 사이트를 적어야 함) 대신 img */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.url} alt={photo.title} loading="lazy" className="aspect-[3/2] w-full object-cover" />
      </a>
      <figcaption className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
        <span className="truncate">{photo.title}</span>
        {onDelete && (
          <Button variant="link" size="sm" onClick={onDelete} className="hover:text-destructive">
            지우기
          </Button>
        )}
      </figcaption>
    </figure>
  );
}
