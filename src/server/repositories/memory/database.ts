import "server-only";
import type { Album, Comment, Photo, Post, UserRecord } from "../../models";

/**
 * memory 모드의 「표」 — 서버 프로세스의 배열 다섯. 다음 번호(AUTO_INCREMENT)도 표마다 둡니다.
 * 개발 서버는 이것을 globalThis에 하나 두어(container.ts) 파일을 고쳐 모듈을 다시 읽어도 데이터가 남고,
 * 테스트는 테스트마다 새로 만듭니다.
 */
export interface MemoryTable<T> {
  rows: T[];
  nextId: number;
}

export interface MemoryDatabase {
  users: MemoryTable<UserRecord>;
  posts: MemoryTable<Post>;
  comments: MemoryTable<Comment>;
  albums: MemoryTable<Album>;
  photos: MemoryTable<Photo>;
}

export function createTable<T extends { id: number }>(rows: T[]): MemoryTable<T> {
  return { rows, nextId: rows.reduce((max, row) => Math.max(max, row.id), 0) + 1 };
}
