"use client";

import { useState, type FormEvent } from "react";
import { postModel, type PostInput } from "@/models";
import { Button, ErrorAlert, Field, Input, Textarea } from "@/shared/ui";

const EMPTY: PostInput = { title: "", body: "" };
const { title: titleRule, body: bodyRule } = postModel.fields;

interface PostFormProps {
  initial?: PostInput;
  submitLabel: string;
  pending: boolean;
  error: string | null;
  onSubmit: (input: PostInput) => void;
  /** 있으면 「지우기」 단추 — 고치기 화면에서만 */
  onDelete?: () => void;
}

/** 새 글 · 고치기가 같이 쓰는 폼. 칸의 글자 수는 models/post.ts의 규칙과 같음 */
export function PostForm({ initial = EMPTY, submitLabel, pending, error, onSubmit, onDelete }: PostFormProps) {
  const [title, setTitle] = useState(initial.title);
  const [body, setBody] = useState(initial.body);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit({ title, body });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Field label={titleRule.label}>
        <Input
          required
          maxLength={titleRule.maxLength}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
      </Field>
      <Field label={bodyRule.label}>
        <Textarea
          required
          rows={10}
          maxLength={bodyRule.maxLength}
          value={body}
          onChange={(event) => setBody(event.target.value)}
        />
      </Field>
      <ErrorAlert message={error} />
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "저장하는 중…" : submitLabel}
        </Button>
        {onDelete && (
          <Button variant="destructive" disabled={pending} onClick={onDelete}>
            지우기
          </Button>
        )}
      </div>
    </form>
  );
}
