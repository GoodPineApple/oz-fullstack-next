import type { Metadata } from "next";
import { AlbumsScreen } from "./_components/AlbumsScreen";

export const metadata: Metadata = { title: "앨범", description: "모든 사람의 앨범" };

/** /albums — 앨범 목록 */
export default function AlbumsPage() {
  return <AlbumsScreen />;
}
