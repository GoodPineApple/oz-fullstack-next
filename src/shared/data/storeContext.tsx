"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useStore as useZustandStore, type StoreApi } from "zustand";

/**
 * Next.js에서 Zustand store를 쓰는 틀 — Zustand 문서 「Setup with Next.js」의 차례 그대로입니다.
 *   1. store를 모듈에 하나 두지 않고 만드는 함수(createStore)만 둠 — 서버가 여러 요청을 받아도 store가 섞이지 않게
 *   2. Provider가 화면(요청)마다 한 번 만들어 context로 내려 줌
 *   3. 훅은 context의 store를 selector로 읽음 — 서버 컴포넌트는 store를 쓰지 않음
 *
 *   export const postsStore = defineStore("posts", () => createResourceStore(api.posts, { order }));
 *   <postsStore.Provider>…</postsStore.Provider>      app/providers.tsx가 모든 기능의 Provider를 감쌈
 *   postsStore.useStore((state) => state.lists)       기능의 hooks.ts가 씀
 */
export interface StoreDefinition<S> {
  Provider: (props: { children: ReactNode }) => ReactNode;
  /** selector로 store의 일부를 읽는 훅 — 바뀐 부분만 다시 그림 */
  useStore: <U>(selector: (state: S) => U) => U;
  /** store 자체 — 구독(subscribe) · getState가 필요할 때(예 : 로그인 상태 듣기) */
  useStoreApi: () => StoreApi<S>;
}

export function defineStore<S>(name: string, create: () => StoreApi<S>): StoreDefinition<S> {
  const Context = createContext<StoreApi<S> | null>(null);

  function Provider({ children }: { children: ReactNode }) {
    // useState의 초기값 함수는 처음 한 번만 — 다시 그려도 같은 store
    const [store] = useState(create);
    return <Context value={store}>{children}</Context>;
  }

  function useStoreApi(): StoreApi<S> {
    const store = useContext(Context);
    if (!store) throw new Error(`${name} store의 Provider가 없습니다 — src/app/providers.tsx에 더합니다`);
    return store;
  }

  function useStore<U>(selector: (state: S) => U): U {
    return useZustandStore(useStoreApi(), selector);
  }

  return { Provider, useStore, useStoreApi };
}
