/**
 * npm run db:reset -- --yes — MySQL(TiDB)의 표 다섯을 지우고 db/schema.sql → db/seed.sql을 실행합니다.
 * .env.local의 DB_ 값으로 연결합니다. 데이터가 모두 사라지므로 --yes가 있어야 하고, 운영(production)에서는 하지 않습니다.
 * TiDB SQL Editor에 두 파일을 붙여 넣고 실행하는 것과 같은 일입니다(README 「데이터 초기화」).
 */
import { serverEnv } from "@/server/config/currentEnv";
import { closeDatabase, connectDatabase } from "@/server/infra/database";
import { createLogger } from "@/server/lib/logger";
import { resetDatabase } from "./sql-files";

const env = serverEnv;
for (const problem of env.problems) console.error(`환경 변수 — ${problem}`);
if (!env.database) {
  console.error("DB_ 값이 비어 있습니다 — .env.local에 TiDB 값을 넣으세요(README 「TiDB Cloud 잇기」)");
  process.exit(1);
}
if (env.production) {
  console.error("운영(production)에서는 db:reset을 하지 않습니다 — 데이터가 모두 사라집니다");
  process.exit(1);
}
const target = `${env.database.host}:${env.database.port}/${env.database.name}`;
if (!process.argv.includes("--yes")) {
  console.log(`${target}의 표 다섯(users · posts · comments · albums · photos)을 지우고 다시 만듭니다. 데이터가 모두 사라집니다.`);
  console.log("계속하려면 : npm run db:reset -- --yes");
  process.exit(1);
}

try {
  await resetDatabase(connectDatabase(env.database, createLogger("silent")));
  console.log(`${target} — 표 다섯을 다시 만들고 예시 데이터를 넣었습니다`);
} finally {
  await closeDatabase();
}
