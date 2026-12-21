import type { Metadata } from "next";
import { LoginScreen } from "./_components/LoginScreen";

export const metadata: Metadata = { title: "로그인" };

/** /login(?next=돌아갈 주소) */
export default function LoginPage() {
  return <LoginScreen />;
}
