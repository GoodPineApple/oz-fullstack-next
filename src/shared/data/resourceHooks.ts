import { useEffect, useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { loadable, type Loadable } from "./loadable";
import { filterFromKey, listKey, type ReadState, type ResourceState } from "./resourceStore";

/**
 * createResourceStore로 만든 store를 화면에서 쓰는 훅 셋(DAY 39 커스텀 훅).
 * 기능(features)의 hooks.ts가 자기 store의 훅(defineStore가 만든 useStore)을 넘겨 이름 붙인 훅을 만듭니다.
 *
 *   export function usePostList(filter?: PostFilter) {
 *     return useResourceList(postsStore.useStore, filter);
 *   }
 */

/** store 훅(postsStore.useStore 등)을 selector로 부르는 모양 */
type StoreHook<S> = <U>(selector: (state: S) => U) => U;

const IDLE_LIST: Loadable<never[]> = loadable.idle([]);
const IDLE_ITEM: Loadable<null> = loadable.idle(null);

export interface ListOptions {
  /** false면 받지 않음 — 예 : 로그인한 사람의 id를 아직 모를 때 */
  enabled?: boolean;
}

/** 목록 — 화면이 열릴 때(필터가 바뀔 때) 새로 받고, 받는 동안에는 전 목록을 그대로 보여 줌 */
export function useResourceList<T, F extends object>(
  useStore: StoreHook<ReadState<T, F>>,
  filter?: F,
  { enabled = true }: ListOptions = {},
): Loadable<T[]> {
  const key = listKey(filter);
  const entry = useStore((state) => state.lists[key]);
  const loadList = useStore((state) => state.loadList);

  // filter는 렌더마다 새 객체 — 내용이 같으면 key가 같으므로, key에서 다시 만든 필터로 받음
  const stableFilter = useMemo(() => filterFromKey<F>(key), [key]);
  useEffect(() => {
    if (enabled) void loadList(stableFilter);
  }, [enabled, loadList, stableFilter]);

  return entry ?? IDLE_LIST;
}

/** 하나 보기 — id가 바뀔 때 받음. 목록에서 이미 받은 항목이면 바로 보여 줌 */
export function useResourceItem<T, F extends object>(
  useStore: StoreHook<ReadState<T, F>>,
  id: number | undefined,
): Loadable<T | null> {
  const entry = useStore((state) => (id ? state.items[id] : undefined));
  const loadItem = useStore((state) => state.loadItem);

  useEffect(() => {
    if (id) void loadItem(id);
  }, [id, loadItem]);

  return entry ?? IDLE_ITEM;
}

/** 쓰기 · 고치기 · 지우기 — saving(보내는 중) · error(실패 문장)와 함께 */
export function useResourceMutations<T, Input, F extends object>(useStore: StoreHook<ResourceState<T, Input, F>>) {
  const mutations = useStore(
    useShallow((state) => ({
      create: state.create,
      update: state.update,
      remove: state.remove,
      saving: state.saving,
      error: state.saveError,
      clearError: state.clearSaveError,
    })),
  );

  // 화면을 떠날 때 남은 오류 문장을 지움 — 다른 화면에 옛 오류가 보이지 않게
  const { clearError } = mutations;
  useEffect(() => clearError, [clearError]);

  return mutations;
}
