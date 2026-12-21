import { createStore, type StoreApi } from "zustand/vanilla";
import { errorMessage } from "../lib/errors";
import type { Comparator } from "../lib/sort";
import { loadable, type Loadable } from "./loadable";
import { matchesFilter, type Identified, type NoFilter, type ReadRepository, type Repository } from "./repository";

/**
 * 데이터 한 종류의 상태를 담는 Zustand store를 만듭니다(DAY 38).
 * 데이터마다 store를 따로 짜지 않고 계약(Repository) 하나를 넘기면 같은 모양의 store가 생깁니다.
 * store는 서버(/api)를 직접 부르지 않고 계약만 압니다 — 부르는 일은 src/api/http.
 * Next.js에서는 모듈에 store 하나를 두지 않고, 만드는 함수만 두어 Provider가 화면(요청)마다 만듭니다(storeContext.tsx).
 *
 *   export const postsStore = defineStore("posts", () => createResourceStore(api.posts, { order: postModel.order }));
 *
 * - lists : 필터마다 목록 하나(예 : 모든 글, sky가 쓴 글)
 * - items : id마다 하나 보기
 * - 쓰기 · 고치기 · 지우기가 성공하면 lists · items를 함께 맞춤(다시 받지 않아도 화면이 바뀜)
 */

/** 필터 하나의 목록 — 어떤 필터로 받았는지도 들고 있어, 새로 만든 항목을 넣을 목록을 고름 */
export interface ListEntry<T, F> extends Loadable<T[]> {
  readonly filter: F | undefined;
}

export interface ReadData<T, F> {
  /** 키는 listKey(filter) */
  lists: Record<string, ListEntry<T, F>>;
  /** 키는 id */
  items: Record<number, Loadable<T | null>>;
}

export interface ReadActions<T, F> {
  loadList(filter?: F): Promise<void>;
  loadItem(id: number): Promise<void>;
  /** 다른 길로 바뀐 항목 하나를 목록 · 하나 보기에 맞춤 — 예 : 관리자가 바꾼 역할(다시 받지 않음) */
  put(item: T): void;
}

export interface WriteData {
  saving: boolean;
  saveError: string | null;
}

export interface WriteActions<T, Input> {
  /** 실패하면 null — 문장은 saveError */
  create(input: Input): Promise<T | null>;
  update(id: number, patch: Partial<Input>): Promise<T | null>;
  remove(id: number): Promise<boolean>;
  clearSaveError(): void;
}

export type ReadState<T, F> = ReadData<T, F> & ReadActions<T, F>;
export type ResourceState<T, Input, F> = ReadState<T, F> & WriteData & WriteActions<T, Input>;

export interface StoreOptions<T> {
  /** 목록 차례 — 새로 만든 항목을 이 차례에 맞춰 넣음 */
  order?: Comparator<T>;
}

/** 필터 → 목록 키. 필드 차례 · 빈 값과 상관없이 같은 필터는 같은 키 */
export function listKey(filter?: object): string {
  const entries = Object.entries(filter ?? {})
    .filter(([, value]) => value !== undefined)
    .sort(([a], [b]) => a.localeCompare(b));
  return entries.length > 0 ? JSON.stringify(entries) : "all";
}

/** listKey의 반대 — 키에서 필터를 다시 만듦(필터 값은 번호 같은 JSON 값이라 그대로 돌아옴) */
export function filterFromKey<F>(key: string): F | undefined {
  if (key === "all") return undefined;
  return Object.fromEntries(JSON.parse(key) as [string, unknown][]) as F;
}

/** 읽기 전용 데이터(예 : 사람)의 store */
export function createReadStore<T extends Identified, F extends object = NoFilter>(
  source: ReadRepository<T, F>,
  options: StoreOptions<T> = {},
): StoreApi<ReadState<T, F>> {
  return createStore<ReadState<T, F>>()((set) => ({
    lists: {},
    items: {},
    ...readActions(source, options.order, set),
  }));
}

/** 읽고 쓰는 데이터(글 · 댓글 · 앨범 · 사진)의 store */
export function createResourceStore<T extends Identified, Input, F extends object = NoFilter>(
  source: Repository<T, Input, F>,
  options: StoreOptions<T> = {},
): StoreApi<ResourceState<T, Input, F>> {
  return createStore<ResourceState<T, Input, F>>()((set) => ({
    lists: {},
    items: {},
    saving: false,
    saveError: null,
    ...readActions(source, options.order, set),
    ...writeActions(source, options.order, set),
  }));
}

// ---- 안쪽 ----

/** store의 일부만 바꾸는 함수 — Zustand의 set을 그대로 넘겨받음 */
type PatchState<S> = (recipe: (state: S) => Partial<S>) => void;

const EMPTY_LIST: Loadable<never[]> = loadable.idle([]);

function readActions<T extends Identified, F extends object>(
  source: ReadRepository<T, F>,
  order: Comparator<T> | undefined,
  patchState: PatchState<ReadData<T, F>>,
): ReadActions<T, F> {
  // 같은 목록 · 항목을 동시에 두 번 받지 않음(한 화면의 부품 여럿이 같은 목록을 부를 때)
  const running = new Map<string, Promise<void>>();
  function once(key: string, task: () => Promise<void>): Promise<void> {
    const current = running.get(key);
    if (current) return current;
    const promise = task().finally(() => running.delete(key));
    running.set(key, promise);
    return promise;
  }

  function setList(key: string, filter: F | undefined, next: (previous: Loadable<T[]>) => Loadable<T[]>) {
    patchState((state) => {
      const previous: Loadable<T[]> = state.lists[key] ?? EMPTY_LIST;
      return { lists: { ...state.lists, [key]: { ...next(previous), filter } } };
    });
  }

  function setItem(id: number, next: (previous: Loadable<T | null>, state: ReadData<T, F>) => Loadable<T | null>) {
    patchState((state) => {
      const previous = state.items[id] ?? loadable.idle(null);
      return { items: { ...state.items, [id]: next(previous, state) } };
    });
  }

  return {
    loadList(filter) {
      const key = listKey(filter);
      return once(`list:${key}`, async () => {
        setList(key, filter, (previous) => loadable.loading(previous));
        try {
          const rows = await source.list(filter);
          setList(key, filter, () => loadable.success(order ? [...rows].sort(order) : rows));
        } catch (error) {
          setList(key, filter, (previous) => loadable.failure(previous, errorMessage(error)));
        }
      });
    },

    loadItem(id) {
      return once(`item:${id}`, async () => {
        // 목록에서 이미 받은 항목이면 그것부터 보여 주고 새로 받음
        setItem(id, (previous, state) =>
          loadable.loading(previous.data ? previous : loadable.idle(findInLists(state.lists, id))),
        );
        try {
          const item = await source.get(id);
          setItem(id, () => loadable.success(item));
        } catch (error) {
          setItem(id, (previous) => loadable.failure(previous, errorMessage(error)));
        }
      });
    },

    put(item) {
      patchState((state) => withItem(state, item, order));
    },
  };
}

function writeActions<T extends Identified, Input, F extends object>(
  source: Repository<T, Input, F>,
  order: Comparator<T> | undefined,
  patchState: PatchState<ReadData<T, F> & WriteData>,
): WriteActions<T, Input> {
  // 쓰기 · 고치기 · 지우기가 같이 쓰는 차례 — 실패하면 saveError에 문장을 남기고 null
  async function save<R>(task: () => Promise<R>): Promise<R | null> {
    patchState(() => ({ saving: true, saveError: null }));
    try {
      return await task();
    } catch (error) {
      patchState(() => ({ saveError: errorMessage(error) }));
      return null;
    } finally {
      patchState(() => ({ saving: false }));
    }
  }

  return {
    create: (input) =>
      save(async () => {
        const item = await source.create(input);
        patchState((state) => withItem(state, item, order));
        return item;
      }),

    update: (id, patch) =>
      save(async () => {
        const item = await source.update(id, patch);
        patchState((state) => withItem(state, item, order));
        return item;
      }),

    remove: async (id) => {
      const done = await save(async () => {
        await source.remove(id);
        patchState((state) => withoutItem(state, id));
        return true;
      });
      return done === true;
    },

    clearSaveError: () => patchState(() => ({ saveError: null })),
  };
}

function findInLists<T extends Identified, F>(lists: ReadData<T, F>["lists"], id: number): T | null {
  for (const entry of Object.values(lists)) {
    const found = entry.data.find((row) => row.id === id);
    if (found) return found;
  }
  return null;
}

/** 새로 만들거나 고친 항목을 필터가 맞는 목록에 넣고(차례 맞춤), 맞지 않게 된 목록에서는 뺌 */
function withItem<T extends Identified, F>(
  state: ReadData<T, F>,
  item: T,
  order: Comparator<T> | undefined,
): Partial<ReadData<T, F>> {
  const lists: ReadData<T, F>["lists"] = {};
  for (const [key, entry] of Object.entries(state.lists)) {
    const had = entry.data.some((row) => row.id === item.id);
    const fits = matchesFilter(item, entry.filter ?? undefined);
    if (!had && !fits) {
      lists[key] = entry;
      continue;
    }
    const rest = entry.data.filter((row) => row.id !== item.id);
    const data = fits ? [...rest, item] : rest;
    lists[key] = { ...entry, data: order ? data.sort(order) : data };
  }
  return { lists, items: { ...state.items, [item.id]: loadable.success(item) } };
}

function withoutItem<T extends Identified, F>(state: ReadData<T, F>, id: number): Partial<ReadData<T, F>> {
  const lists: ReadData<T, F>["lists"] = {};
  for (const [key, entry] of Object.entries(state.lists)) {
    lists[key] = entry.data.some((row) => row.id === id)
      ? { ...entry, data: entry.data.filter((row) => row.id !== id) }
      : entry;
  }
  return { lists, items: { ...state.items, [id]: loadable.success(null) } };
}
