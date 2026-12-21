import type { Metadata } from "next";
import { UsersScreen } from "./_components/UsersScreen";

export const metadata: Metadata = { title: "사람", description: "글과 앨범을 올린 사람들" };

/** /users — 사람 목록 */
export default function UsersPage() {
  return <UsersScreen />;
}
