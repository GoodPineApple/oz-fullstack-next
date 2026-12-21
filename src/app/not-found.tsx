import type { Metadata } from "next";
import { NotFoundView } from "./_components/NotFoundView";

export const metadata: Metadata = { title: "없는 페이지" };

/** 어느 폴더에도 없는 주소 */
export default function NotFound() {
  return <NotFoundView />;
}
