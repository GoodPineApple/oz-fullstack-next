import "server-only";
import { passwords } from "../../lib/password";
import { usernameFromEmail } from "../../models";
import { createTable, type MemoryDatabase } from "../../repositories/memory";
import { seedData, toSeedRows, type SeedData } from "./data";

/**
 * 예시 데이터 → memory 모드의 표 다섯. 만든 때는 「지금으로부터 몇 분 전」(seed.sql의 NOW() - INTERVAL과 같은 뜻).
 * 비밀번호 해시는 seed.sql과 같은 값(passwords.hashForSeed) — 예시 계정으로 두 모드에서 똑같이 로그인됩니다.
 */
export function seedMemoryDatabase(data: SeedData = seedData, now: Date = new Date()): MemoryDatabase {
  const rows = toSeedRows(data);
  const at = (minutesAgo: number) => new Date(now.getTime() - minutesAgo * 60_000).toISOString();
  return {
    users: createTable(
      rows.users.map((user) => ({
        id: user.id,
        name: user.name,
        username: usernameFromEmail(user.email),
        email: user.email,
        role: user.role,
        passwordHash: passwords.hashForSeed(user.password, user.key),
      })),
    ),
    posts: createTable(
      rows.posts.map(({ minutesAgo, ...post }) => ({ ...post, createdAt: at(minutesAgo), updatedAt: at(minutesAgo) })),
    ),
    albums: createTable(
      rows.albums.map(({ minutesAgo, ...album }) => ({ ...album, createdAt: at(minutesAgo), updatedAt: at(minutesAgo) })),
    ),
    photos: createTable(
      rows.photos.map(({ minutesAgo, ...photo }) => ({ ...photo, createdAt: at(minutesAgo), updatedAt: at(minutesAgo) })),
    ),
    comments: createTable(
      rows.comments.map(({ minutesAgo, ...comment }) => ({ ...comment, createdAt: at(minutesAgo), updatedAt: at(minutesAgo) })),
    ),
  };
}
