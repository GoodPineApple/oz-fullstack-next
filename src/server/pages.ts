import "server-only";
import { toId } from "@/shared/lib/fields";
import { serverEnv } from "./config/currentEnv";
import { appContainer, appLogger } from "./container";
import { demoAccounts } from "./db/seed/data";
import type { Album, Photo, Post, User } from "./models";
import type { Services } from "./services";

/**
 * 서버 파일(page · layout · sitemap의 generateMetadata 등)이 데이터를 읽는 창구 — services를 바로 부릅니다(/api를 거치지 않음).
 * 브라우저 파일("use client")에서는 import하지 못합니다(server-only · npm run check:layers). 화면 본문은 브라우저가 /api로 받습니다.
 * 데이터를 못 읽으면(운영인데 키가 빔 · DB 오류 · 없는 번호) null — 페이지는 기본 메타데이터로 그려집니다.
 */
async function read<T>(task: (services: Services) => Promise<T>): Promise<T | null> {
  if (!serverEnv.ready) return null;
  try {
    return await task(appContainer().services);
  } catch (error) {
    // 없는 번호(404)는 흔한 일 — 그 밖의 오류만 로그에
    if (!(error instanceof Error && "status" in error && error.status === 404)) appLogger.error("페이지 데이터를 읽지 못함", error);
    return null;
  }
}

const byId = <T>(id: string, task: (services: Services, id: number) => Promise<T>) => {
  const number = toId(id);
  return number === null ? Promise.resolve(null) : read((services) => task(services, number));
};

export const pageData = {
  /** /posts/[id] — 글 하나 */
  post: (id: string): Promise<Post | null> => byId(id, (services, number) => services.posts.get(number)),

  /** /users/[id] — 사람과 글 · 앨범 수 */
  user: (id: string): Promise<{ user: User; postCount: number; albumCount: number } | null> =>
    byId(id, async (services, number) => {
      const user = await services.users.get(number);
      const [posts, albums] = await Promise.all([services.posts.list({ userId: number }), services.albums.list({ userId: number })]);
      return { user, postCount: posts.length, albumCount: albums.length };
    }),

  /** /albums/[id] — 앨범과 주인 · 사진 */
  album: (id: string): Promise<{ album: Album; owner: User | null; photos: Photo[] } | null> =>
    byId(id, async (services, number) => {
      const album = await services.albums.get(number);
      const [owner, photos] = await Promise.all([
        services.users.get(album.userId).catch(() => null),
        services.photos.listByAlbum(number),
      ]);
      return { album, owner, photos };
    }),

  /** sitemap.xml — 글 · 앨범 · 사람 */
  async all(): Promise<{ posts: Post[]; albums: Album[]; users: User[] }> {
    const result = await read(async (services) => {
      const [posts, albums, users] = await Promise.all([services.posts.list(), services.albums.list(), services.users.list()]);
      return { posts, albums, users };
    });
    return result ?? { posts: [], albums: [], users: [] };
  },
};

/** 화면 맨 위 알림에 넘길 것 — 서버의 비어 있는 키(이름만)와 memory 모드의 예시 계정 */
export interface ServerNotice {
  production: boolean;
  mode: "database" | "memory";
  missing: { group: string; label: string; keys: readonly string[]; whenMissing: string; guide: string }[];
  demoAccounts: { name: string; email: string; password: string; role: string }[];
}

export function serverNotice(): ServerNotice {
  return {
    production: serverEnv.production,
    mode: serverEnv.mode,
    missing: serverEnv.missing.map(({ group, label, keys, whenMissing, guide }) => ({ group, label, keys, whenMissing, guide })),
    // 예시 계정은 memory 모드(개발에서만 켜짐)에서만 — MySQL에는 seed.sql을 넣은 사람이 비밀번호를 바꿨을 수 있음
    demoAccounts: serverEnv.mode === "memory" && !serverEnv.production ? demoAccounts() : [],
  };
}
