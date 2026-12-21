import "server-only";

/**
 * 서버 환경 변수 — 이름 · 쓰임 · 비었을 때 하는 일은 여기 한 곳에만 적습니다(브라우저로 가는 NEXT_PUBLIC_…은 src/shared/config/env.ts).
 *
 *   읽기   readServerEnv(값 묶음, NODE_ENV) — 앱은 currentEnv.ts가 process.env의 값을 이름으로 하나씩 넘김
 *   모드   DB 묶음이 모두 있으면 database, 아니면 memory(예시 데이터). 운영(NODE_ENV=production)에서 쓸 수 없는 키가 있으면 ready=false → /api가 503
 *   알림   쓸 수 없는 키(비었거나 형식이 틀림)는 missing에 이름만 — 첫 요청 때 서버 로그 · 화면 맨 위 알림 · GET /api/health
 *   기본값 SERVER_ENV_DEFAULTS의 키는 비어 있어도 알림 없이 기본값
 *   더하기 SERVER_ENV_GROUPS(또는 SERVER_ENV_DEFAULTS)에 한 줄 + currentEnv.ts에 같은 이름 한 줄(docs/recipes/add-env-key.md) — npm run check가 두 목록을 비교
 */

export interface ServerEnvGroupSpec {
  /** 알림에 보이는 이름 */
  readonly label: string;
  /** .env.local의 키 — 묶음 안의 키가 모두 맞아야 그 기능이 켜짐 */
  readonly keys: readonly string[];
  /** 키가 비었을 때 앱이 하는 일 — 개발 · 운영 */
  readonly whenMissing: { readonly development: string; readonly production: string };
  /** 값을 얻는 곳(README의 절) */
  readonly guide: string;
}

export const SERVER_ENV_GROUPS = {
  database: {
    label: "MySQL(TiDB Cloud)",
    keys: ["DB_HOST", "DB_PORT", "DB_NAME", "DB_USER", "DB_PASSWORD", "DB_SSL"],
    whenMissing: {
      development: "memory 모드 — 예시 데이터로 켜짐(서버를 다시 켜면 처음으로)",
      production: "/api가 503",
    },
    guide: "README 「TiDB Cloud 잇기」",
  },
  jwt: {
    label: "로그인 토큰 서명",
    keys: ["JWT_SECRET"],
    whenMissing: {
      development: "켤 때마다 새 임시 값 — 서버를 다시 켜면 모두 로그아웃",
      production: "/api가 503",
    },
    guide: "README 「환경 변수」",
  },
  redis: {
    label: "Redis(Redis Cloud)",
    keys: ["REDIS_URL"],
    whenMissing: {
      development: "세션 · 캐시 · 요청 제한을 서버 메모리에(서버를 다시 켜면 모두 로그아웃)",
      production: "/api가 503",
    },
    guide: "README 「Redis Cloud 잇기」",
  },
} as const satisfies Record<string, ServerEnvGroupSpec>;

export type ServerEnvGroupName = keyof typeof SERVER_ENV_GROUPS;


/** 값 묶음 — currentEnv.ts가 만든 객체 */
export type ServerEnvSource = Readonly<Record<string, string | undefined>>;

export interface DatabaseConfig {
  readonly host: string;
  readonly port: number;
  readonly name: string;
  readonly user: string;
  readonly password: string;
  /** TLS(암호화한 연결) — TiDB Cloud는 true, 내 컴퓨터의 MySQL은 false */
  readonly ssl: boolean;
}

/** 쓸 수 없는 키가 있는 묶음 */
export interface MissingServerGroup {
  readonly group: ServerEnvGroupName;
  readonly label: string;
  /** 비었거나 형식이 틀린 키의 이름만 — 값은 담지 않음 */
  readonly keys: readonly string[];
  /** 지금(개발 · 운영)의 할 일 */
  readonly whenMissing: string;
  readonly guide: string;
}

export interface ServerEnv {
  /** NODE_ENV=production — next build · next start · Vercel */
  readonly production: boolean;
  /** database : DB 묶음이 모두 맞음 / memory : 예시 데이터(개발에서만 쓰임) */
  readonly mode: "database" | "memory";
  readonly database: DatabaseConfig | null;
  readonly jwtSecret: string | null;
  readonly redisUrl: string | null;
  /** Redis 키의 앞말(쿠키 이름은 src/shared/config/app.ts의 SESSION_COOKIE) */
  readonly appName: string;
  readonly sessionTtlSeconds: number;
  /** 0이면 캐시를 쓰지 않음 */
  readonly cacheTtlSeconds: number;
  readonly missing: readonly MissingServerGroup[];
  /** false면 운영인데 쓸 수 없는 키가 있음 — /api가 503 */
  readonly ready: boolean;
}

/**
 * 정해 둔 값이 있는 키 — 비어 있어도 알림 없이 기본값으로 켜짐(①판 API와 같은 이름)
 *   APP_NAME            Redis 키 앞말 — 한 Redis를 여러 서비스가 나눠 써도 키가 겹치지 않게(DAY59)
 *   SESSION_TTL_SECONDS 로그인이 이어지는 시간(초) — 토큰 만료 · 세션 TTL · 쿠키 Max-Age가 같음(DAY60)
 *   CACHE_TTL_SECONDS   글 하나 · 글 목록을 캐시에 두는 시간(초) — 0이면 캐시를 쓰지 않음(DAY60)
 */
export const SERVER_ENV_DEFAULTS = {
  APP_NAME: "oz-fullstack-next",
  SESSION_TTL_SECONDS: "3600",
  CACHE_TTL_SECONDS: "60",
} as const;

/** 서버가 읽는 모든 키 — currentEnv.ts의 목록과 같아야 함(npm run check:layers가 비교) */
export const SERVER_ENV_KEYS: readonly string[] = [
  ...Object.values(SERVER_ENV_GROUPS).flatMap((group) => group.keys),
  ...Object.keys(SERVER_ENV_DEFAULTS),
];

/** 키 하나의 형식 확인 — 틀리면 까닭 한 줄(값은 담지 않음) */
const FORMAT_CHECKS: Readonly<Record<string, (value: string, production: boolean) => string | null>> = {
  DB_PORT: (value) => (/^\d{1,5}$/.test(value) && Number(value) <= 65535 ? null : "포트 번호(숫자)여야 합니다"),
  DB_SSL: (value) => (value === "true" || value === "false" ? null : "true 또는 false여야 합니다"),
  REDIS_URL: (value) => (/^rediss?:\/\/\S+$/.test(value) ? null : "redis:// 또는 rediss://로 시작해야 합니다"),
  // 운영에서는 짧은 비밀값을 받지 않음 — 만들기 : node -p "require('node:crypto').randomBytes(32).toString('hex')"
  JWT_SECRET: (value, production) => (!production || value.length >= 32 ? null : "운영에서는 32자 이상이어야 합니다"),
  APP_NAME: (value) => (/^[a-z0-9][a-z0-9-]{0,39}$/.test(value) ? null : "영어 소문자 · 숫자 · -로 40자까지여야 합니다"),
  SESSION_TTL_SECONDS: (value) => (/^\d+$/.test(value) && Number(value) >= 60 ? null : "60 이상의 정수(초)여야 합니다"),
  CACHE_TTL_SECONDS: (value) => (/^\d+$/.test(value) ? null : "0 이상의 정수(초)여야 합니다"),
};

/** 앞뒤 빈칸을 뺀 글자 — 비었으면 null */
function text(source: ServerEnvSource, key: string): string | null {
  const value = source[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

/** 값 묶음 → ServerEnv. problems에는 형식이 틀린 키와 까닭(서버 로그에만 찍음) */
export function readServerEnv(source: ServerEnvSource, nodeEnv: string | undefined): ServerEnv & { problems: readonly string[] } {
  const production = nodeEnv === "production";
  const values: Record<string, string> = {};
  const missing: MissingServerGroup[] = [];
  const problems: string[] = [];

  for (const group of Object.keys(SERVER_ENV_GROUPS) as ServerEnvGroupName[]) {
    const spec: ServerEnvGroupSpec = SERVER_ENV_GROUPS[group];
    const unusable: string[] = [];
    for (const key of spec.keys) {
      const value = text(source, key);
      const problem = value === null ? null : (FORMAT_CHECKS[key]?.(value, production) ?? null);
      if (value === null || problem) {
        unusable.push(key);
        if (problem) problems.push(`${key} — ${problem}`);
      } else {
        values[key] = value;
      }
    }
    if (unusable.length > 0) {
      missing.push({
        group,
        label: spec.label,
        keys: unusable,
        whenMissing: production ? spec.whenMissing.production : spec.whenMissing.development,
        guide: spec.guide,
      });
    }
  }

  // 기본값이 있는 키 — 비었거나 형식이 틀리면 기본값(틀린 것은 problems에만)
  const setting = (key: keyof typeof SERVER_ENV_DEFAULTS): string => {
    const value = text(source, key);
    const problem = value === null ? null : FORMAT_CHECKS[key]?.(value, production);
    if (problem) problems.push(`${key} — ${problem}(기본값 ${SERVER_ENV_DEFAULTS[key]}로 켬)`);
    return value !== null && !problem ? value : SERVER_ENV_DEFAULTS[key];
  };

  const has = (group: ServerEnvGroupName) => !missing.some((item) => item.group === group);
  const database: DatabaseConfig | null = has("database")
    ? {
        host: values.DB_HOST,
        port: Number(values.DB_PORT),
        name: values.DB_NAME,
        user: values.DB_USER,
        password: values.DB_PASSWORD,
        ssl: values.DB_SSL === "true",
      }
    : null;

  return {
    production,
    mode: database ? "database" : "memory",
    database,
    jwtSecret: has("jwt") ? values.JWT_SECRET : null,
    redisUrl: has("redis") ? values.REDIS_URL : null,
    appName: setting("APP_NAME"),
    sessionTtlSeconds: Number(setting("SESSION_TTL_SECONDS")),
    cacheTtlSeconds: Number(setting("CACHE_TTL_SECONDS")),
    missing,
    ready: !production || missing.length === 0,
    problems,
  };
}

/** 쓸 수 없는 키 이름만 한 줄로 — 503 응답 · 로그 */
export function missingKeyNames(env: Pick<ServerEnv, "missing">): string[] {
  return env.missing.flatMap((group) => group.keys);
}
