-- schema.sql — oz-fullstack-next의 표 다섯
-- TiDB Cloud SQL Editor(또는 MySQL)에 붙여 넣고 모두 실행합니다. 처음이면 맨 앞에 두 줄을 더해 실행
--   CREATE DATABASE oz_fullstack_next;
--   USE oz_fullstack_next;
-- 다음은 seed.sql(예시 데이터). 명령 하나로 하려면 npm run db:reset — README 「데이터 초기화」
--
-- · 글자 수(VARCHAR)는 src/models의 필드 규칙과 같은 숫자 — npm run check:seed가 비교
-- · 표마다 생성 · 수정 기록 넷(created_at · created_by · updated_at · updated_by) — DAY 44 · 45의 모델 규칙
-- · 글 → 댓글, 앨범 → 사진은 ON DELETE CASCADE — services가 차례로 지우고, 표가 한 번 더 받침
-- · 표를 바꾸면 src/server/models/sequelize의 모델 정의도 같이 고침(Sequelize의 sync는 쓰지 않음)

-- 사람 — 가입하면 한 줄
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(254) NOT NULL UNIQUE,  -- 소문자로 저장(같은 주소로 두 번 가입하지 못함)
  password_hash CHAR(60) NOT NULL,  -- bcrypt 해시(60자) — 비밀번호는 저장하지 않음
  name VARCHAR(50) NOT NULL,
  username VARCHAR(30) NOT NULL,  -- 이메일의 @ 앞(표시용)
  role ENUM('user', 'admin') NOT NULL DEFAULT 'user',  -- 관리자는 SQL로만(README 「관리자 만들기」)
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,  -- 생성일
  created_by INT,  -- 생성자 (가입은 비움)
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,  -- 수정일
  updated_by INT  -- 수정자
) DEFAULT CHARSET = utf8mb4;

-- 글 — 사람 한 명이 여럿을 씀 (1 : N)
CREATE TABLE IF NOT EXISTS posts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,  -- 쓴 사람
  title VARCHAR(100) NOT NULL,
  body VARCHAR(10000) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by INT,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by INT,
  INDEX posts_user_created (user_id, created_at),  -- ?userId= 목록
  FOREIGN KEY (user_id) REFERENCES users (id)
) DEFAULT CHARSET = utf8mb4;

-- 댓글 — 글 하나에 여럿 (1 : N), 글을 지우면 함께 지워짐
CREATE TABLE IF NOT EXISTS comments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  post_id INT NOT NULL,
  user_id INT NOT NULL,  -- 쓴 사람
  body VARCHAR(1000) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by INT,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by INT,
  INDEX comments_post (post_id),
  FOREIGN KEY (post_id) REFERENCES posts (id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users (id)
) DEFAULT CHARSET = utf8mb4;

-- 앨범 — 사람 한 명이 여럿을 만듦 (1 : N)
CREATE TABLE IF NOT EXISTS albums (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,  -- 만든 사람
  title VARCHAR(100) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by INT,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by INT,
  INDEX albums_user (user_id),
  FOREIGN KEY (user_id) REFERENCES users (id)
) DEFAULT CHARSET = utf8mb4;

-- 사진 — 앨범 하나에 여럿 (1 : N), 앨범을 지우면 함께 지워짐
CREATE TABLE IF NOT EXISTS photos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  album_id INT NOT NULL,
  user_id INT NOT NULL,  -- 더한 사람(앨범 주인)
  title VARCHAR(100) NOT NULL,
  url VARCHAR(2000) NOT NULL,  -- https://… 사진 주소(파일 올리기는 없음 — docs/DECISIONS.md)
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by INT,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by INT,
  INDEX photos_album (album_id),
  FOREIGN KEY (album_id) REFERENCES albums (id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users (id)
) DEFAULT CHARSET = utf8mb4;
