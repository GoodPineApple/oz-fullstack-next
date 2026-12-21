/**
 * SQL 파일 실행 — npm run db:reset · npm run test:db가 db/schema.sql · db/seed.sql을 넣을 때.
 * TiDB SQL Editor에 붙여 넣고 실행하는 것과 같은 일을 명령 하나로 합니다.
 */
import { readFile } from "node:fs/promises";
import type { Sequelize } from "sequelize";

export const SQL_FILES = {
  schema: new URL("../db/schema.sql", import.meta.url),
  seed: new URL("../db/seed.sql", import.meta.url),
};

/** 표 다섯을 지우는 차례 — 가리키는 표(댓글 · 사진)부터 */
const DROP_ORDER = ["comments", "photos", "posts", "albums", "users"];

/** 문장 나누기 — ; 로 나누되 '…' 안의 ; 와 -- 주석은 건너뜀(글자 안의 \' · '' 도 글자로) */
export function splitSql(text: string): string[] {
  const statements: string[] = [];
  let current = "";
  let inString = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (!inString && ch === "-" && text[i + 1] === "-") {
      while (i < text.length && text[i] !== "\n") i += 1;
      current += "\n";
      continue;
    }
    if (inString && ch === "\\") {
      current += ch + (text[i + 1] ?? "");
      i += 1;
      continue;
    }
    if (ch === "'") {
      if (inString && text[i + 1] === "'") {
        current += "''";
        i += 1;
        continue;
      }
      inString = !inString;
    }
    if (!inString && ch === ";") {
      if (current.trim()) statements.push(current.trim());
      current = "";
      continue;
    }
    current += ch;
  }
  if (current.trim()) statements.push(current.trim());
  return statements;
}

export async function runSqlFile(sequelize: Sequelize, file: URL): Promise<number> {
  const statements = splitSql(await readFile(file, "utf8"));
  for (const statement of statements) await sequelize.query(statement);
  return statements.length;
}

/** 표를 지우고 다시 만든 뒤 예시 데이터를 넣음 — 데이터가 모두 사라집니다 */
export async function resetDatabase(sequelize: Sequelize): Promise<void> {
  for (const table of DROP_ORDER) await sequelize.query(`DROP TABLE IF EXISTS ${table}`);
  await runSqlFile(sequelize, SQL_FILES.schema);
  await runSqlFile(sequelize, SQL_FILES.seed);
}
