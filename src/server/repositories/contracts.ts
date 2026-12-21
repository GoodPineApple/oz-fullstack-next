import "server-only";
import type {
  Album,
  AlbumFilter,
  AlbumInput,
  Comment,
  CommentFilter,
  CommentInput,
  Id,
  Me,
  NewUser,
  Photo,
  PhotoFilter,
  PhotoInput,
  Post,
  PostFilter,
  PostInput,
  ProfileInput,
  User,
  UserRecord,
} from "../models";

/**
 * 데이터 읽고 쓰기 계약(Repository) — 구현 둘(memory · sequelize)이 모두 이 모양을 따릅니다.
 * services는 이 계약만 알고, 어떤 구현인지는 모릅니다(고르는 곳은 container.ts).
 *
 *   list(filter)               SELECT … WHERE 필터 ORDER BY 모델의 차례
 *   get(id)                    없으면 null
 *   create(values, actorId)    만든 행 — created_by · updated_by는 actorId
 *   update(id, patch, actorId) 고친 행, 없으면 null — updated_by는 actorId
 *   remove(id)                 지움(없어도 오류 없음)
 *
 * 권한 · 함께 지우기 · 캐시는 services가 합니다. 저장소는 받은 값을 그대로 읽고 씁니다.
 */
export interface Repository<T, Create, Patch, Filter> {
  list(filter?: Filter): Promise<T[]>;
  get(id: Id): Promise<T | null>;
  create(values: Create, actorId: Id): Promise<T>;
  update(id: Id, patch: Patch, actorId: Id): Promise<T | null>;
  remove(id: Id): Promise<void>;
}

/** 사람 — 가입 · 로그인에 쓰는 함수가 더 있음 */
export interface UsersRepository {
  list(): Promise<User[]>;
  get(id: Id): Promise<User | null>;
  /** 로그인한 나(이메일 · 역할까지) */
  getMe(id: Id): Promise<Me | null>;
  /** 로그인할 때 — 해시까지 */
  findByEmail(email: string): Promise<UserRecord | null>;
  /** 이메일이 겹치면 409 */
  create(values: NewUser): Promise<Me>;
  update(id: Id, patch: Partial<ProfileInput>, actorId: Id): Promise<User | null>;
}

/** 만들 때 저장소에 넘기는 값 — 입력값 + 만든 사람 */
export type NewPost = PostInput & { userId: Id };
export type NewComment = CommentInput & { userId: Id };
export type NewAlbum = AlbumInput & { userId: Id };
export type NewPhoto = PhotoInput & { userId: Id };

/** 고칠 때 넘기는 값 — 모델의 editable 칸만 */
export type PostPatch = Partial<PostInput>;
export type CommentPatch = Partial<Pick<CommentInput, "body">>;
export type AlbumPatch = Partial<AlbumInput>;
export type PhotoPatch = Partial<Pick<PhotoInput, "title" | "url">>;

export type PostsRepository = Repository<Post, NewPost, PostPatch, PostFilter>;

export interface CommentsRepository extends Repository<Comment, NewComment, CommentPatch, CommentFilter> {
  /** 글 하나의 댓글을 모두 지움 — 글을 지울 때 */
  removeByPost(postId: Id): Promise<void>;
}

export type AlbumsRepository = Repository<Album, NewAlbum, AlbumPatch, AlbumFilter>;

export interface PhotosRepository extends Repository<Photo, NewPhoto, PhotoPatch, PhotoFilter> {
  /** 앨범 하나의 사진을 모두 지움 — 앨범을 지울 때 */
  removeByAlbum(albumId: Id): Promise<void>;
}

export interface Repositories {
  users: UsersRepository;
  posts: PostsRepository;
  comments: CommentsRepository;
  albums: AlbumsRepository;
  photos: PhotosRepository;
}
