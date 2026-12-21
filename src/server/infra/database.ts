import "server-only";
import mysql2 from "mysql2";
import { Sequelize } from "sequelize";
import type { DatabaseConfig } from "../config/env";
import type { Logger } from "../lib/logger";

/**
 * MySQL 연결(DAY 52) — DB 묶음이 모두 있을 때(database 모드) container.ts가 부릅니다.
 *
 * 연결은 이 프로세스에 하나(globalThis) — 개발 서버가 파일을 고칠 때마다 모듈을 다시 읽어도 연결 풀이 쌓이지 않게.
 * dialectModule로 mysql2를 직접 넘깁니다 — Sequelize는 mysql2를 이름으로 불러오는데(require('mysql2')),
 * 그렇게 부른 패키지는 Vercel이 배포 파일에 넣을 패키지를 찾을 때 보이지 않을 수 있어서입니다.
 * sequelize · mysql2는 next.config.ts의 serverExternalPackages — 번들에 넣지 않고 node_modules에서 그대로 읽습니다.
 */
/** 내 컴퓨터 안의 주소 — 연결이 컴퓨터 밖으로 나가지 않음 */
const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

const globalForDatabase = globalThis as unknown as { ozSequelize?: { key: string; sequelize: Sequelize } };

export function connectDatabase(config: DatabaseConfig, logger: Logger): Sequelize {
  const key = `${config.user}@${config.host}:${config.port}/${config.name}`;
  const existing = globalForDatabase.ozSequelize;
  if (existing && existing.key === key) return existing.sequelize;

  // MySQL 8 이후의 기본 로그인 방식(caching_sha2_password)은 TLS가 없으면 서버의 공개 키를 받아야 함 —
  // mysql2는 가로챌 위험 때문에 기본으로 막으므로, 연결이 컴퓨터 밖으로 나가지 않는 내 컴퓨터의 MySQL에서만 허락(Express 판과 같음)
  const allowPublicKeyRetrieval = !config.ssl && LOOPBACK_HOSTS.has(config.host);
  const sequelize = new Sequelize(config.name, config.user, config.password, {
    host: config.host,
    port: config.port,
    dialect: "mysql",
    dialectModule: mysql2,
    dialectOptions: {
      charset: "utf8mb4",
      // DB_SSL이 true면 TLS(암호화한 연결) — TiDB Cloud는 TLS만 받음. 인증서를 확인하고 TLS 1.2 이상(DAY 52와 같음)
      ssl: config.ssl ? { minVersion: "TLSv1.2", rejectUnauthorized: true } : undefined,
      allowPublicKeyRetrieval,
    },
    // 서버리스(Vercel)는 인스턴스가 많아질 수 있어 인스턴스마다 연결을 적게 — 무료 TiDB의 연결 수를 아낌
    pool: { max: 5, min: 0, idle: 10_000, acquire: 30_000 },
    timezone: "+00:00",
    logging: false,
  });
  logger.info("MySQL 연결 준비", { host: config.host, database: config.name });
  globalForDatabase.ozSequelize = { key, sequelize };
  return sequelize;
}

/** 끊기 — 테스트 · 스크립트가 끝날 때 */
export async function closeDatabase(): Promise<void> {
  const existing = globalForDatabase.ozSequelize;
  delete globalForDatabase.ozSequelize;
  if (existing) await existing.sequelize.close();
}
