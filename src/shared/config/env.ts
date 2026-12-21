/**
 * 화면 쪽 환경 변수 — 이름 · 쓰임 · 비었을 때 앱이 하는 일은 여기 한 곳에만 적습니다.
 * 서버 쪽 키(DB · JWT · Redis)는 src/server/config/env.ts — 브라우저 코드에는 들어가지 않습니다.
 *
 *   읽기   readEnv(값 묶음) — 앱은 currentEnv.ts가 process.env의 값을 이름으로 하나씩 넘김
 *   알림   묶음의 키가 하나라도 비면 missing에 들어가고, 화면 맨 위 알림(app/_components/EnvNotice)에 그 키 이름이 보임
 *   더하기 ENV_GROUPS에 묶음 하나 + currentEnv.ts에 같은 이름 한 줄(docs/recipes/add-env-key.md) — npm run check가 두 목록을 비교
 *
 * 화면 · 상태 도구를 쓰지 않는 순수 TypeScript라 서버 · 브라우저에서 같이 돕니다.
 */

/** 값 묶음 — currentEnv.ts가 만든 객체 */
export type EnvSource = Readonly<Record<string, unknown>>;

/** 키 묶음 하나 — 묶음 안의 키가 모두 있어야 그 기능이 켜짐 */
interface EnvGroupSpec {
  /** 알림에 보이는 이름 */
  readonly label: string;
  /** 앱에서 쓰는 이름 → .env.local의 키 */
  readonly fields: Readonly<Record<string, string>>;
  /** 하나라도 비었을 때 앱이 하는 일 */
  readonly whenMissing: string;
  /** 값을 얻는 곳(README의 절) */
  readonly guide: string;
}

export const ENV_GROUPS = {
  analytics: {
    label: "Google Analytics",
    fields: { measurementId: "NEXT_PUBLIC_GA_ID" },
    whenMissing: "방문 통계를 모으지 않음",
    guide: "README 「Google Analytics 잇기」",
  },
} as const satisfies Record<string, EnvGroupSpec>;

/** 선택 값 — 비어 있어도 알림 없음 */
export const OPTIONAL_ENV = {
  /** 배포 주소의 도메인 — Vercel이 빌드할 때 넣어 줌(서버에서만). 없으면 http://localhost:3201 */
  siteDomain: "VERCEL_PROJECT_PRODUCTION_URL",
} as const;

/** 화면 쪽이 읽는 모든 키 — currentEnv.ts의 목록과 같아야 함(npm run check:layers가 비교) */
export const ENV_KEYS: readonly string[] = [
  ...Object.values(ENV_GROUPS).flatMap((group) => Object.values(group.fields)),
  ...Object.values(OPTIONAL_ENV),
];

export type EnvGroupName = keyof typeof ENV_GROUPS;

/** 묶음의 값 — fields의 이름마다 글자 하나 */
export type EnvGroupValues<N extends EnvGroupName> = {
  readonly [F in keyof (typeof ENV_GROUPS)[N]["fields"]]: string;
};

/** 비어 있는 키가 있는 묶음 */
export interface MissingEnvGroup {
  readonly group: string;
  readonly label: string;
  /** 비어 있는 키만 — 묶음의 다른 키는 적혀 있음 */
  readonly keys: readonly string[];
  readonly whenMissing: string;
  readonly guide: string;
}

/** readEnv가 돌려주는 것 — 묶음마다 값(모두 있을 때만, 아니면 null) + 사이트 주소 + 비어 있는 키 */
export type Env = { readonly [N in EnvGroupName]: EnvGroupValues<N> | null } & {
  /** https://도메인 또는 http://localhost:3201 — sitemap · Open Graph 주소의 앞부분 */
  readonly siteUrl: string;
  readonly missing: readonly MissingEnvGroup[];
};

/** 앞뒤 빈칸을 뺀 글자 — 비었으면 null */
function text(source: EnvSource, key: string): string | null {
  const value = source[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

/** 값 묶음 → Env. 묶음을 더해도 이 함수는 그대로입니다 */
export function readEnv(source: EnvSource): Env {
  const values: Record<string, Record<string, string> | null> = {};
  const missing: MissingEnvGroup[] = [];

  for (const group of Object.keys(ENV_GROUPS) as EnvGroupName[]) {
    const { label, fields, whenMissing, guide } = ENV_GROUPS[group];
    const found: Record<string, string> = {};
    const empty: string[] = [];
    for (const [field, key] of Object.entries(fields)) {
      const value = text(source, key);
      if (value === null) empty.push(key);
      else found[field] = value;
    }
    values[group] = empty.length === 0 ? found : null;
    if (empty.length > 0) missing.push({ group, label, keys: empty, whenMissing, guide });
  }

  const domain = text(source, OPTIONAL_ENV.siteDomain);
  return {
    ...(values as { [N in EnvGroupName]: EnvGroupValues<N> | null }),
    siteUrl: domain ? `https://${domain}` : "http://localhost:3201",
    missing,
  };
}
