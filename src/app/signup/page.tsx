import type { Metadata } from "next";
import { SignupScreen } from "./_components/SignupScreen";

export const metadata: Metadata = { title: "회원가입" };

/** /signup */
export default function SignupPage() {
  return <SignupScreen />;
}
