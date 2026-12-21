import type { Album, AlbumFilter, AlbumInput } from "@/models/album";
import type { Comment, CommentFilter, CommentInput } from "@/models/comment";
import type { Photo, PhotoFilter, PhotoInput } from "@/models/photo";
import type { Post, PostFilter, PostInput } from "@/models/post";
import type { Me, SignInInput, SignUpInput, User } from "@/models/user";
import type { ReadRepository, Repository } from "@/shared/data/repository";

/**
 * 화면이 데이터 조회부에 바라는 것 — 구현(http/)이 이 모양을 따릅니다.
 * 화면 · store는 이 계약만 알고, 데이터가 서버의 어느 주소에서 오는지는 모릅니다(index.ts가 구현을 고름).
 */

export interface AuthApi {
  /** 로그인 상태가 바뀔 때마다(처음 한 번 포함) listener를 부름 — 돌려받은 함수를 부르면 구독 끝 */
  onChange(listener: (user: Me | null) => void): () => void;
  /** 가입하면 바로 로그인된 채 — POST /api/auth/signup 다음 POST /api/auth/login */
  signUp(input: SignUpInput): Promise<Me>;
  signIn(input: SignInInput): Promise<Me>;
  signOut(): Promise<void>;
}

export interface Api {
  auth: AuthApi;
  users: ReadRepository<User>;
  posts: Repository<Post, PostInput, PostFilter>;
  comments: Repository<Comment, CommentInput, CommentFilter>;
  albums: Repository<Album, AlbumInput, AlbumFilter>;
  photos: Repository<Photo, PhotoInput, PhotoFilter>;
}
