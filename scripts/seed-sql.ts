/**
 * 예시 데이터 → db/seed.sql
 *   npm run seed:sql     src/server/db/seed/data.ts를 바꾼 뒤 seed.sql을 다시 만듦
 *   npm run check:seed   (npm run check에 들어 있음) 아래 넷을 확인하고 틀리면 실패
 *     ① 예시 데이터가 models의 필드 규칙에 맞는지 · 가리키는 key가 있는지 · key · 이메일이 겹치지 않는지
 *     ② 예시 계정의 해시로 data.ts의 비밀번호가 맞는지
 *     ③ schema.sql의 VARCHAR 길이가 models의 글자 수와 같은지(새 열은 아래 COLUMN_RULES에 한 줄)
 *     ④ seed.sql이 지금 data.ts로 만든 것과 같은지
 */
import { readFile, writeFile } from "node:fs/promises";
import {
  ROLES,
  USERNAME_MAX_LENGTH,
  albumModel,
  commentModel,
  photoModel,
  postModel,
  signUpFields,
  usernameFromEmail,
} from "@/models";
import { seedData, toSeedRows, type SeedRows } from "@/server/db/seed/data";
import { passwords } from "@/server/lib/password";
import { ValidationError, parseFields, type FieldRules } from "@/shared/lib/fields";

const SCHEMA_FILE = new URL("../db/schema.sql", import.meta.url);
const SEED_FILE = new URL("../db/seed.sql", import.meta.url);

/** schema.sql의 VARCHAR 열 ↔ 글자 수 — 열을 더하면 여기에도 한 줄 */
const COLUMN_RULES: Record<string, number | undefined> = {
  "users.email": signUpFields.email.maxLength,
  "users.name": signUpFields.name.maxLength,
  "users.username": USERNAME_MAX_LENGTH,
  "posts.title": postModel.fields.title.maxLength,
  "posts.body": postModel.fields.body.maxLength,
  "comments.body": commentModel.fields.body.maxLength,
  "albums.title": albumModel.fields.title.maxLength,
  "photos.title": photoModel.fields.title.maxLength,
  "photos.url": photoModel.fields.url.maxLength,
};

/** MySQL 글자 — ' 는 '' 로, \ 는 \\ 로, 줄바꿈은 \n 으로 */
function quote(value: string): string {
  return `'${value.replaceAll("\\", "\\\\").replaceAll("'", "''").replaceAll("\n", "\\n").replaceAll("\r", "\\r")}'`;
}

const ago = (minutes: number) => `NOW() - INTERVAL ${minutes} MINUTE`;

function insert(table: string, columns: string[], rows: string[][]): string {
  if (rows.length === 0) return "";
  const values = rows.map((row) => `  (${row.join(", ")})`).join(",\n");
  return `INSERT INTO ${table} (${columns.join(", ")}) VALUES\n${values};\n`;
}

/** data.ts → seed.sql 글 — 번호를 적어 넣어 memory 모드와 같은 번호(/posts/1이 같은 글)가 됨 */
function toSql(rows: SeedRows): string {
  const audit = (minutesAgo: number, userId: number | null) => {
    const by = userId === null ? "NULL" : String(userId);
    return [ago(minutesAgo), by, ago(minutesAgo), by];
  };
  const auditColumns = ["created_at", "created_by", "updated_at", "updated_by"];
  return [
    "-- seed.sql — 예시 데이터(사람 셋 · 글 넷 · 댓글 넷 · 앨범 둘 · 사진 다섯)",
    "-- src/server/db/seed/data.ts에서 npm run seed:sql이 만든 파일입니다 — 손으로 고치지 말고 data.ts를 고친 뒤 다시 만듭니다.",
    "-- schema.sql 다음에, 빈 표에 실행합니다(번호를 적어 넣으므로 이미 들어 있으면 겹친다는 오류).",
    "-- 비밀번호는 bcrypt 해시만 들어 있습니다 — 예시 계정의 비밀번호는 README 「바로 켜기」.",
    "",
    insert(
      "users",
      ["id", "email", "password_hash", "name", "username", "role", ...auditColumns],
      rows.users.map((user) => [
        String(user.id),
        quote(user.email),
        quote(passwords.hashForSeed(user.password, user.key)),
        quote(user.name),
        quote(usernameFromEmail(user.email)),
        quote(user.role),
        ...audit(user.minutesAgo, null),
      ]),
    ),
    insert(
      "posts",
      ["id", "user_id", "title", "body", ...auditColumns],
      rows.posts.map((post) => [String(post.id), String(post.userId), quote(post.title), quote(post.body), ...audit(post.minutesAgo, post.userId)]),
    ),
    insert(
      "albums",
      ["id", "user_id", "title", ...auditColumns],
      rows.albums.map((album) => [String(album.id), String(album.userId), quote(album.title), ...audit(album.minutesAgo, album.userId)]),
    ),
    insert(
      "photos",
      ["id", "album_id", "user_id", "title", "url", ...auditColumns],
      rows.photos.map((photo) => [
        String(photo.id),
        String(photo.albumId),
        String(photo.userId),
        quote(photo.title),
        quote(photo.url),
        ...audit(photo.minutesAgo, photo.userId),
      ]),
    ),
    insert(
      "comments",
      ["id", "post_id", "user_id", "body", ...auditColumns],
      rows.comments.map((comment) => [
        String(comment.id),
        String(comment.postId),
        String(comment.userId),
        quote(comment.body),
        ...audit(comment.minutesAgo, comment.userId),
      ]),
    ),
  ].join("\n");
}

/** ① 예시 데이터가 규칙에 맞는지 — 틀린 곳을 모두 모아 돌려줌 */
function validate(rows: SeedRows): string[] {
  const problems: string[] = [];
  const check = <T>(label: string, rules: FieldRules<T>, value: Record<string, unknown>) => {
    try {
      const parsed = parseFields(rules, value) as Record<string, unknown>;
      // 다듬은 값(앞뒤 빈칸 · 소문자)이 원래 값과 다르면 예시 데이터를 고치라고 알림
      for (const [key, original] of Object.entries(value)) {
        if (key in parsed && parsed[key] !== original) problems.push(`${label} : ${key} 「${String(original)}」 → 「${String(parsed[key])}」로 적어 주세요`);
      }
    } catch (error) {
      if (!(error instanceof ValidationError)) throw error;
      for (const [key, message] of Object.entries(error.fields)) problems.push(`${label} : ${key} — ${message}`);
    }
  };
  const duplicates = (label: string, values: string[]) => {
    const seen = new Set<string>();
    for (const value of values) {
      if (seen.has(value)) problems.push(`${label} 「${value}」가 두 번 나옵니다`);
      seen.add(value);
    }
  };
  duplicates("사람 key", seedData.users.map((user) => user.key));
  duplicates("글 key", seedData.posts.map((post) => post.key));
  duplicates("앨범 key", seedData.albums.map((album) => album.key));
  duplicates("이메일", rows.users.map((user) => user.email));

  for (const user of rows.users) {
    check(`사람 ${user.id}`, signUpFields, { name: user.name, email: user.email, password: user.password });
    if (!ROLES.includes(user.role)) problems.push(`사람 ${user.id} : role은 ${ROLES.join(" · ")} 가운데 하나`);
    if (usernameFromEmail(user.email).length > USERNAME_MAX_LENGTH) problems.push(`사람 ${user.id} : 이메일의 @ 앞이 ${USERNAME_MAX_LENGTH}자를 넘습니다`);
  }
  for (const post of rows.posts) check(`글 ${post.id}`, postModel.fields, { title: post.title, body: post.body });
  for (const comment of rows.comments) check(`댓글 ${comment.id}`, commentModel.fields, { postId: comment.postId, body: comment.body });
  for (const album of rows.albums) check(`앨범 ${album.id}`, albumModel.fields, { title: album.title });
  for (const photo of rows.photos) check(`사진 ${photo.id}`, photoModel.fields, { albumId: photo.albumId, title: photo.title, url: photo.url });
  return problems;
}

/** ③ schema.sql의 VARCHAR(n) ↔ COLUMN_RULES */
function compareLengths(schema: string): string[] {
  const problems: string[] = [];
  const found = new Map<string, number>();
  for (const table of schema.matchAll(/CREATE TABLE(?: IF NOT EXISTS)? (\w+) \(([\s\S]*?)\n\)/g)) {
    for (const column of table[2].matchAll(/^\s*(\w+) VARCHAR\((\d+)\)/gm)) found.set(`${table[1]}.${column[1]}`, Number(column[2]));
  }
  for (const [column, length] of found) {
    if (!(column in COLUMN_RULES)) problems.push(`schema.sql의 ${column} VARCHAR(${length}) — scripts/seed-sql.ts의 COLUMN_RULES에 규칙을 이어 주세요`);
    else if (COLUMN_RULES[column] !== length) problems.push(`schema.sql의 ${column}는 VARCHAR(${length}), models 규칙은 ${COLUMN_RULES[column]}자 — 같은 숫자로`);
  }
  for (const column of Object.keys(COLUMN_RULES)) {
    if (!found.has(column)) problems.push(`COLUMN_RULES의 ${column}이 schema.sql에 없습니다`);
  }
  return problems;
}

const checkOnly = process.argv.includes("--check");
let rows: SeedRows;
try {
  rows = toSeedRows(seedData);
} catch (error) {
  console.error(`예시 데이터를 확인하세요 — ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}

const problems = validate(rows);
for (const user of rows.users) {
  if (!(await passwords.verify(user.password, passwords.hashForSeed(user.password, user.key)))) {
    problems.push(`사람 ${user.id}의 해시로 비밀번호가 맞지 않습니다`);
  }
}
problems.push(...compareLengths(await readFile(SCHEMA_FILE, "utf8")));

const sql = toSql(rows);
if (checkOnly) {
  const current = await readFile(SEED_FILE, "utf8").catch(() => null);
  if (current !== sql) problems.push("db/seed.sql이 data.ts로 만든 것과 다릅니다 — npm run seed:sql로 다시 만드세요");
}

if (problems.length > 0) {
  console.error("예시 데이터 확인에 실패했습니다");
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

if (checkOnly) {
  console.log(`check:seed — 예시 데이터 · schema.sql 길이 ${Object.keys(COLUMN_RULES).length}곳 · seed.sql 모두 맞습니다`);
} else {
  await writeFile(SEED_FILE, sql);
  console.log(
    `db/seed.sql을 만들었습니다 — 사람 ${rows.users.length} · 글 ${rows.posts.length} · 댓글 ${rows.comments.length} · 앨범 ${rows.albums.length} · 사진 ${rows.photos.length}`,
  );
}
