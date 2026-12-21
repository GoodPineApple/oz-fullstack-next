"use client";

import { useState, type FormEvent } from "react";
import { photoModel } from "@/models";
import { Button, Field, Input } from "@/shared/ui";

const { title: titleRule, url: urlRule } = photoModel.fields;

interface PhotoFormProps {
  pending: boolean;
  /** 성공하면 true — 칸을 비움 */
  onSubmit: (values: { title: string; url: string }) => Promise<boolean>;
}

/** 사진 더하기 — 이미지 파일은 올리지 않고 주소(https://…)만 저장 */
export function PhotoForm({ pending, onSubmit }: PhotoFormProps) {
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (await onSubmit({ title, url })) {
      setTitle("");
      setUrl("");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-[1fr_2fr_auto] sm:items-end">
      <Field label={titleRule.label}>
        <Input
          required
          maxLength={titleRule.maxLength}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
      </Field>
      <Field label={urlRule.label}>
        <Input
          type="url"
          required
          placeholder="https://"
          maxLength={urlRule.maxLength}
          value={url}
          onChange={(event) => setUrl(event.target.value)}
        />
      </Field>
      <Button type="submit" disabled={pending}>
        사진 더하기
      </Button>
    </form>
  );
}
