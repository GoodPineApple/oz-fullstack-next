import type { Album } from "./album";
import type { Comment } from "./comment";
import type { Id } from "./entity";
import type { Photo } from "./photo";
import type { Post } from "./post";
import type { Role, User } from "./user";

/**
 * 권한 규칙 — 「누가 무엇을 고치고 지울 수 있는가」를 적은 곳은 여기 하나입니다.
 *   막는 곳 : 서버의 services(어기면 403) — 이 함수가 false면 서비스가 httpError(403)를 던짐
 *   보이는 곳 : 화면이 「고치기 · 지우기」 단추를 보일지 정할 때 같은 함수를 씀(막는 일은 하지 않음)
 * 규칙을 바꾸면 서버 테스트(test/)와 화면이 함께 따라옵니다.
 */

/** 요청한 사람 — 서버는 쿠키의 토큰 · 세션으로 확인한 사람, 화면은 로그인한 나 */
export interface Actor {
  id: Id;
  role: Role;
}

const isAdmin = (actor: Actor) => actor.role === "admin";
const isOwner = (actor: Actor, row: { userId: Id }) => actor.id === row.userId;

export const can = {
  // 글 — 쓴 사람이 고치고, 쓴 사람이나 관리자가 지움
  updatePost: (actor: Actor, post: Post) => isOwner(actor, post),
  deletePost: (actor: Actor, post: Post) => isOwner(actor, post) || isAdmin(actor),

  // 댓글 — 쓴 사람이 고치고, 댓글 쓴 사람 · 글쓴이 · 관리자가 지움
  updateComment: (actor: Actor, comment: Comment) => isOwner(actor, comment),
  deleteComment: (actor: Actor, comment: Comment, post: Post | null) =>
    isOwner(actor, comment) || (post !== null && isOwner(actor, post)) || isAdmin(actor),

  // 앨범 — 만든 사람이 고치고, 만든 사람이나 관리자가 지움
  updateAlbum: (actor: Actor, album: Album) => isOwner(actor, album),
  deleteAlbum: (actor: Actor, album: Album) => isOwner(actor, album) || isAdmin(actor),

  // 사진 — 앨범 주인만 더하고 고침, 주인이나 관리자가 지움
  addPhoto: (actor: Actor, album: Album) => isOwner(actor, album),
  updatePhoto: (actor: Actor, photo: Photo) => isOwner(actor, photo),
  deletePhoto: (actor: Actor, photo: Photo) => isOwner(actor, photo) || isAdmin(actor),

  // 프로필 — 나만
  updateProfile: (actor: Actor, user: User) => actor.id === user.id,
};
