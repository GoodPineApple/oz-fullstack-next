"use client";

import { useState, type FormEvent } from "react";
import { commentModel } from "@/models";
import { Button, Field, Textarea } from "@/shared/ui";

const bodyRule = commentModel.fields.body;

interface CommentFormProps {
  pending: boolean;
  /** 성공하면 true — 칸을 비움 */
  onSubmit: (body: string) => Promise<boolean>;
}

/** 댓글 쓰기 */
export function CommentForm({ pending, onSubmit }: CommentFormProps) {
  const [body, setBody] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (await onSubmit(body)) setBody("");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <Field label={bodyRule.label}>
        <Textarea
          required
          rows={3}
          maxLength={bodyRule.maxLength}
          value={body}
          onChange={(event) => setBody(event.target.value)}
        />
      </Field>
      <Button type="submit" disabled={pending}>
        {pending ? "보내는 중…" : "댓글 달기"}
      </Button>
    </form>
  );
}
