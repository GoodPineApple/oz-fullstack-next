import "server-only";
import type { Comparator } from "@/shared/lib/sort";
import type { Entity, Id } from "../../models";
import type { Repository } from "../contracts";
import type { MemoryTable } from "./database";

/**
 * 표 하나의 memory 구현 — 글 · 댓글 · 앨범 · 사진이 같이 씁니다.
 * 꺼내 줄 때마다 복사본 — 받은 쪽이 고쳐도 표의 값은 그대로(DB에서 읽은 것과 같게)
 */
export function createMemoryRepository<T extends Entity, Create extends { userId: Id }, Patch extends object, Filter extends object>(
  table: MemoryTable<T>,
  order: Comparator<T>,
  now: () => Date,
): Repository<T, Create, Patch, Filter> & { removeWhere(match: (row: T) => boolean): void } {
  const copy = (row: T): T => ({ ...row });
  const matches = (row: T, filter: Filter | undefined) =>
    Object.entries(filter ?? {}).every(([key, value]) => value === undefined || (row as Record<string, unknown>)[key] === value);

  return {
    async list(filter) {
      return table.rows.filter((row) => matches(row, filter)).sort(order).map(copy);
    },

    async get(id) {
      const row = table.rows.find((item) => item.id === id);
      return row ? copy(row) : null;
    },

    async create(values) {
      const at = now().toISOString();
      // 받은 값(입력값 + userId)에 번호 · 만든 때를 붙임 — T의 나머지 칸은 Create가 채움
      const row = { ...values, id: table.nextId++, createdAt: at, updatedAt: at } as unknown as T;
      table.rows.push(row);
      return copy(row);
    },

    async update(id, patch) {
      const row = table.rows.find((item) => item.id === id);
      if (!row) return null;
      Object.assign(row, patch, { updatedAt: now().toISOString() });
      return copy(row);
    },

    async remove(id) {
      table.rows = table.rows.filter((row) => row.id !== id);
    },

    removeWhere(match) {
      table.rows = table.rows.filter((row) => !match(row));
    },
  };
}
