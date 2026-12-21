"use client";

import { useState, type FormEvent } from "react";
import { signUpFields, type SignUpInput } from "@/models";
import { Button, ErrorAlert, Field, Input } from "@/shared/ui";

interface AuthFormProps {
  mode: "login" | "signup";
  pending: boolean;
  error: string | null;
  /** 로그인에서는 name이 빈 글자 */
  onSubmit: (values: SignUpInput) => void;
}

/** 로그인 · 회원가입이 같이 쓰는 폼 — 회원가입에는 이름 칸이 더 있음 */
export function AuthForm({ mode, pending, error, onSubmit }: AuthFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const isSignup = mode === "signup";

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit({ name, email, password });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {isSignup && (
        <Field label="이름">
          <Input
            required
            maxLength={signUpFields.name.maxLength}
            autoComplete="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </Field>
      )}
      <Field label="이메일">
        <Input
          type="email"
          required
          maxLength={signUpFields.email.maxLength}
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </Field>
      <Field label={isSignup ? `비밀번호(${signUpFields.password.minLength}자 이상)` : "비밀번호"}>
        <Input
          type="password"
          required
          minLength={isSignup ? signUpFields.password.minLength : undefined}
          autoComplete={isSignup ? "new-password" : "current-password"}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </Field>
      <ErrorAlert message={error} />
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "보내는 중…" : isSignup ? "가입하기" : "로그인"}
      </Button>
    </form>
  );
}
