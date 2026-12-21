"use client";

import type { ComponentType, ReactNode } from "react";
import { AlbumsProvider } from "@/features/albums";
import { AuthProvider, useAuthListener } from "@/features/auth";
import { CommentsProvider } from "@/features/comments";
import { PhotosProvider } from "@/features/photos";
import { PostsProvider } from "@/features/posts";
import { UsersProvider } from "@/features/users";

/**
 * 기능마다 store 하나 — 화면(브라우저)마다 따로 만들어 서버에서 여러 사람이 store를 같이 쓰지 않게 합니다
 * (Zustand 문서 「Setup with Next.js」). 새 기능의 store를 더하면 이 목록에 한 줄(docs/recipes/add-resource.md).
 */
const STORE_PROVIDERS: ComponentType<{ children: ReactNode }>[] = [
  AuthProvider,
  UsersProvider,
  PostsProvider,
  CommentsProvider,
  AlbumsProvider,
  PhotosProvider,
];

/** 앱 전체를 감쌈(app/layout.tsx) — [A, B] → <A><B>{children}</B></A>, 그 안에서 로그인 상태를 구독 */
export function Providers({ children }: { children: ReactNode }) {
  const content = (
    <>
      <AuthListener />
      {children}
    </>
  );
  return STORE_PROVIDERS.reduceRight<ReactNode>((inner, Provider) => <Provider>{inner}</Provider>, content);
}

function AuthListener() {
  useAuthListener();
  return null;
}
