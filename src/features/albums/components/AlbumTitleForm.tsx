"use client";

import { useState, type FormEvent } from "react";
import { albumModel } from "@/models";
import { Button, Field, Input } from "@/shared/ui";

const titleRule = albumModel.fields.title;

interface AlbumTitleFormProps {
  label: string;
  /** 고칠 때의 지금 이름 — 없으면 새 앨범(성공하면 칸을 비움) */
  initial?: string;
  submitLabel: string;
  pending: boolean;
  /** 성공하면 true */
  onSubmit: (title: string) => Promise<boolean>;
}

/** 앨범 이름 하나만 받는 폼 — 새 앨범 · 이름 고치기 */
export function AlbumTitleForm({ label, initial = "", submitLabel, pending, onSubmit }: AlbumTitleFormProps) {
  const [title, setTitle] = useState(initial);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if ((await onSubmit(title)) && !initial) setTitle("");
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-end gap-2">
      <Field label={label} className="flex-1">
        <Input
          required
          maxLength={titleRule.maxLength}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
      </Field>
      <Button type="submit" disabled={pending}>
        {submitLabel}
      </Button>
    </form>
  );
}
