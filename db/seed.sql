-- seed.sql — 예시 데이터(사람 셋 · 글 넷 · 댓글 넷 · 앨범 둘 · 사진 다섯)
-- src/server/db/seed/data.ts에서 npm run seed:sql이 만든 파일입니다 — 손으로 고치지 말고 data.ts를 고친 뒤 다시 만듭니다.
-- schema.sql 다음에, 빈 표에 실행합니다(번호를 적어 넣으므로 이미 들어 있으면 겹친다는 오류).
-- 비밀번호는 bcrypt 해시만 들어 있습니다 — 예시 계정의 비밀번호는 README 「바로 켜기」.

INSERT INTO users (id, email, password_hash, name, username, role, created_at, created_by, updated_at, updated_by) VALUES
  (1, 'demo@example.com', '$2b$10$BhrkBME4iIE6AD6NA8fr7Op.c3x5kCKQV3TBF0W/BvulnPzFUzWji', '오즈', 'demo', 'admin', NOW() - INTERVAL 15 MINUTE, NULL, NOW() - INTERVAL 15 MINUTE, NULL),
  (2, 'sky@example.com', '$2b$10$AA5BBNiIAo5Juu7dQ/OhieEV74Ofmbbd1MBfrrjZYge7DbTVOUZC.', '김하늘', 'sky', 'user', NOW() - INTERVAL 15 MINUTE, NULL, NOW() - INTERVAL 15 MINUTE, NULL),
  (3, 'sea@example.com', '$2b$10$rTl5yEQSjMzY0AFkB7qv5uWmfobl4E1CveQFRCy1lEdn8mZL9tk.G', '이바다', 'sea', 'user', NOW() - INTERVAL 15 MINUTE, NULL, NOW() - INTERVAL 15 MINUTE, NULL);

INSERT INTO posts (id, user_id, title, body, created_at, created_by, updated_at, updated_by) VALUES
  (1, 3, '처음 할 일', 'docs/PRODUCT.md에 내 서비스를 한 장으로 적고,\nAI에게 「docs/recipes/add-resource.md 차례대로 ○○를 더해 줘」라고 해 보세요.', NOW() - INTERVAL 14 MINUTE, 3, NOW() - INTERVAL 14 MINUTE, 3),
  (2, 2, '첫 글', 'JSONPlaceholder의 posts처럼 글마다 쓴 사람(userId)이 있습니다.', NOW() - INTERVAL 13 MINUTE, 2, NOW() - INTERVAL 13 MINUTE, 2),
  (3, 1, '폴더와 층', 'API는 route.ts → controllers → services → repositories → models 차례로 부릅니다.\nSequelize를 부르는 코드는 src/server/repositories/sequelize에만 있고, npm run check가 층을 검사합니다.', NOW() - INTERVAL 12 MINUTE, 1, NOW() - INTERVAL 12 MINUTE, 1),
  (4, 1, '오즈 풀스택에 오신 것을 환영합니다', '이 글은 예시 데이터입니다.\n.env.local에 TiDB 값을 넣고 db/schema.sql · db/seed.sql을 실행하면 같은 데이터가 MySQL에 들어갑니다.', NOW() - INTERVAL 11 MINUTE, 1, NOW() - INTERVAL 11 MINUTE, 1);

INSERT INTO albums (id, user_id, title, created_at, created_by, updated_at, updated_by) VALUES
  (1, 2, '산책길', NOW() - INTERVAL 10 MINUTE, 2, NOW() - INTERVAL 10 MINUTE, 2),
  (2, 1, '여행', NOW() - INTERVAL 9 MINUTE, 1, NOW() - INTERVAL 9 MINUTE, 1);

INSERT INTO photos (id, album_id, user_id, title, url, created_at, created_by, updated_at, updated_by) VALUES
  (1, 1, 2, '강아지', 'https://picsum.photos/id/1025/600/400', NOW() - INTERVAL 8 MINUTE, 2, NOW() - INTERVAL 8 MINUTE, 2),
  (2, 1, 2, '풍경', 'https://picsum.photos/id/1050/600/400', NOW() - INTERVAL 7 MINUTE, 2, NOW() - INTERVAL 7 MINUTE, 2),
  (3, 2, 1, '강', 'https://picsum.photos/id/1015/600/400', NOW() - INTERVAL 6 MINUTE, 1, NOW() - INTERVAL 6 MINUTE, 1),
  (4, 2, 1, '폭포', 'https://picsum.photos/id/1039/600/400', NOW() - INTERVAL 5 MINUTE, 1, NOW() - INTERVAL 5 MINUTE, 1),
  (5, 2, 1, '숲', 'https://picsum.photos/id/1043/600/400', NOW() - INTERVAL 4 MINUTE, 1, NOW() - INTERVAL 4 MINUTE, 1);

INSERT INTO comments (id, post_id, user_id, body, created_at, created_by, updated_at, updated_by) VALUES
  (1, 2, 1, '첫 글 축하해요.', NOW() - INTERVAL 3 MINUTE, 1, NOW() - INTERVAL 3 MINUTE, 1),
  (2, 3, 2, 'controllers에서 Sequelize를 부르면 npm run check가 실패합니다.', NOW() - INTERVAL 2 MINUTE, 2, NOW() - INTERVAL 2 MINUTE, 2),
  (3, 4, 2, '반갑습니다!', NOW() - INTERVAL 1 MINUTE, 2, NOW() - INTERVAL 1 MINUTE, 2),
  (4, 4, 3, '잘 쓸게요.', NOW() - INTERVAL 0 MINUTE, 3, NOW() - INTERVAL 0 MINUTE, 3);
