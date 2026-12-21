import { useMemo } from "react";
import type { User } from "@/models";
import { useResourceItem, useResourceList } from "@/shared/data/resourceHooks";
import { usersStore } from "./store";

/** 사람 목록 */
export function useUserList() {
  return useResourceList(usersStore.useStore);
}

/** 사람 한 명 */
export function useUser(id: number | undefined) {
  return useResourceItem(usersStore.useStore, id);
}

/** userId → 사람. 글 · 댓글 · 앨범에 쓴 사람 이름을 붙일 때 */
export function useUserLookup(): (id: number) => User | undefined {
  const { data } = useUserList();
  return useMemo(() => {
    const byId = new Map(data.map((user) => [user.id, user]));
    return (id: number) => byId.get(id);
  }, [data]);
}
