import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { UiGalleryScreen } from "./_components/UiGalleryScreen";

export const metadata: Metadata = { title: "화면 부품", robots: { index: false, follow: false } };

/** /dev/ui — 화면 부품 모아 보기. npm run dev에서만 열리고, 배포한 사이트(npm run build)에서는 404 */
export default function UiGalleryPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <UiGalleryScreen />;
}
