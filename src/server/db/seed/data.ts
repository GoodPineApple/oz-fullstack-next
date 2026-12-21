import "server-only";
import type { Role } from "@/models";

/**
 * 예시 데이터 — 여기 한 곳을 고치면 두 곳에 들어갑니다.
 *   memory 모드 : 서버가 첫 요청을 받을 때 메모리에 넣음(repositories/memory)
 *   MySQL : npm run seed:sql 이 이 파일로 db/seed.sql을 만듦(TiDB SQL Editor에서 실행)
 *
 * 번호(id)는 배열 차례대로 1, 2, 3 … — 두 곳이 같은 번호라 memory 모드와 MySQL에서 같은 주소(/posts/1)가 같은 글입니다.
 * 글 · 앨범은 key로, 댓글 · 사진은 그 key로 서로를 가리킵니다.
 * 배열은 만든 차례(먼저 만든 것이 위) — 목록에서는 새것이 앞에 보입니다.
 * 계정은 개발용입니다. 서비스를 열기 전에 비밀번호를 바꾸거나 지웁니다(README 「데이터 초기화」).
 */

export interface SeedUser {
  key: string;
  name: string;
  email: string;
  password: string;
  role?: Role; // 없으면 user
}

export interface SeedPost {
  key: string;
  user: string; // SeedUser.key
  title: string;
  body: string;
}

export interface SeedAlbum {
  key: string;
  user: string; // SeedUser.key
  title: string;
}

export interface SeedPhoto {
  album: string; // SeedAlbum.key — 사진은 앨범 주인이 올림
  title: string;
  url: string;
}

export interface SeedComment {
  post: string; // SeedPost.key
  user: string; // SeedUser.key
  body: string;
}

export interface SeedData {
  users: SeedUser[];
  posts: SeedPost[];
  albums: SeedAlbum[];
  photos: SeedPhoto[];
  comments: SeedComment[];
}

// Lorem Picsum(picsum.photos)의 사진 주소
const picsum = (id: number) => `https://picsum.photos/id/${id}/600/400`;

export const seedData: SeedData = {
  users: [
    { key: "demo", name: "오즈", email: "demo@example.com", password: "demo1234", role: "admin" },
    { key: "sky", name: "김하늘", email: "sky@example.com", password: "sky12345" },
    { key: "sea", name: "이바다", email: "sea@example.com", password: "sea12345" },
  ],
  posts: [
    {
      key: "sea-first",
      user: "sea",
      title: "처음 할 일",
      body: "docs/PRODUCT.md에 내 서비스를 한 장으로 적고,\nAI에게 「docs/recipes/add-resource.md 차례대로 ○○를 더해 줘」라고 해 보세요.",
    },
    {
      key: "sky-first",
      user: "sky",
      title: "첫 글",
      body: "JSONPlaceholder의 posts처럼 글마다 쓴 사람(userId)이 있습니다.",
    },
    {
      key: "layers",
      user: "demo",
      title: "폴더와 층",
      body: "API는 route.ts → controllers → services → repositories → models 차례로 부릅니다.\nSequelize를 부르는 코드는 src/server/repositories/sequelize에만 있고, npm run check가 층을 검사합니다.",
    },
    {
      key: "welcome",
      user: "demo",
      title: "오즈 풀스택에 오신 것을 환영합니다",
      body: "이 글은 예시 데이터입니다.\n.env.local에 TiDB 값을 넣고 db/schema.sql · db/seed.sql을 실행하면 같은 데이터가 MySQL에 들어갑니다.",
    },
  ],
  albums: [
    { key: "walk", user: "sky", title: "산책길" },
    { key: "trip", user: "demo", title: "여행" },
  ],
  photos: [
    { album: "walk", title: "강아지", url: picsum(1025) },
    { album: "walk", title: "풍경", url: picsum(1050) },
    { album: "trip", title: "강", url: picsum(1015) },
    { album: "trip", title: "폭포", url: picsum(1039) },
    { album: "trip", title: "숲", url: picsum(1043) },
  ],
  comments: [
    { post: "sky-first", user: "demo", body: "첫 글 축하해요." },
    { post: "layers", user: "sky", body: "controllers에서 Sequelize를 부르면 npm run check가 실패합니다." },
    { post: "welcome", user: "sky", body: "반갑습니다!" },
    { post: "welcome", user: "sea", body: "잘 쓸게요." },
  ],
};

/** 예시 데이터에 번호 · 만든 때를 붙인 행 — memory 모드와 seed.sql이 같은 값을 씀 */
export interface SeedRows {
  users: { id: number; key: string; name: string; email: string; password: string; role: Role; minutesAgo: number }[];
  posts: { id: number; userId: number; title: string; body: string; minutesAgo: number }[];
  albums: { id: number; userId: number; title: string; minutesAgo: number }[];
  photos: { id: number; albumId: number; userId: number; title: string; url: string; minutesAgo: number }[];
  comments: { id: number; postId: number; userId: number; body: string; minutesAgo: number }[];
}

/**
 * key를 번호로 바꾸고, 만든 때를 「몇 분 전」으로 붙입니다.
 * 글 → 앨범 → 사진 → 댓글 차례로 1분씩 간격을 두고, 마지막 것이 지금(0분 전).
 * 가리키는 key가 없으면 멈춥니다(npm run check:seed가 먼저 알려 줌).
 */
export function toSeedRows(data: SeedData = seedData): SeedRows {
  const idOf = (list: { key: string }[], key: string, label: string) => {
    const index = list.findIndex((item) => item.key === key);
    if (index === -1) throw new Error(`예시 데이터에 없는 ${label} key "${key}"`);
    return index + 1;
  };
  const total = data.posts.length + data.albums.length + data.photos.length + data.comments.length;
  let order = 0;
  const minutesAgo = () => total - 1 - order++;

  const users = data.users.map((user, index) => ({
    id: index + 1,
    key: user.key,
    name: user.name,
    email: user.email,
    password: user.password,
    role: user.role ?? ("user" as const),
    minutesAgo: total, // 사람은 글 · 앨범보다 먼저
  }));
  const posts = data.posts.map((post, index) => ({
    id: index + 1,
    userId: idOf(data.users, post.user, "사람"),
    title: post.title,
    body: post.body,
    minutesAgo: minutesAgo(),
  }));
  const albums = data.albums.map((album, index) => ({
    id: index + 1,
    userId: idOf(data.users, album.user, "사람"),
    title: album.title,
    minutesAgo: minutesAgo(),
  }));
  const photos = data.photos.map((photo, index) => {
    const albumId = idOf(data.albums, photo.album, "앨범");
    return {
      id: index + 1,
      albumId,
      userId: albums[albumId - 1].userId,
      title: photo.title,
      url: photo.url,
      minutesAgo: minutesAgo(),
    };
  });
  const comments = data.comments.map((comment, index) => ({
    id: index + 1,
    postId: idOf(data.posts, comment.post, "글"),
    userId: idOf(data.users, comment.user, "사람"),
    body: comment.body,
    minutesAgo: minutesAgo(),
  }));
  return { users, posts, albums, photos, comments };
}

/** 예시 계정 — memory 모드에서 화면 맨 위 알림에 보임(로그인해 보라고) */
export function demoAccounts(data: SeedData = seedData): { name: string; email: string; password: string; role: Role }[] {
  return data.users.map((user) => ({ name: user.name, email: user.email, password: user.password, role: user.role ?? "user" }));
}
