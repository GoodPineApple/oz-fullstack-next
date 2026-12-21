# 새 환경 변수(API 키) — 예 : 메일 보내기 `MAIL_API_KEY`

키 이름은 스키마(`env.ts`)와 읽는 곳(`currentEnv.ts`) 두 파일에만 씁니다. 다른 파일에 키 이름 글자를 쓰거나 `process.env`를 읽으면 `npm run check:layers`가 막습니다. 스키마에 적으면 화면 맨 위 알림 · 서버 로그 · `GET /api/health` · 운영 503이 저절로 따라옵니다.

## 1. 어디에 둘지

| 키 | 자리 | 비었을 때 |
|---|---|---|
| 서버만 쓰는 비밀값 — 운영에서 꼭 있어야 함 | `src/server/config/env.ts`의 `SERVER_ENV_GROUPS` | 개발 : 알림 + 대신 할 일 / 운영 : `/api`가 503 |
| 서버 설정 — 정해 둔 값이 있음 | 같은 파일의 `SERVER_ENV_DEFAULTS` | 알림 없이 기본값 |
| 브라우저에서 쓰는 값(`NEXT_PUBLIC_…`) — 비밀값이 아님 | `src/shared/config/env.ts`의 `ENV_GROUPS` | 알림 + 그 기능을 끔 |

`NEXT_PUBLIC_`으로 시작하는 값은 빌드할 때 브라우저 코드에 들어갑니다. API 키 · 비밀번호는 서버 쪽에만 둡니다.

## 2. 서버 키 — `src/server/config/env.ts`

```ts
export const SERVER_ENV_GROUPS = {
  // … database · jwt · redis
  mail: {
    label: "메일 보내기",
    keys: ["MAIL_API_KEY"],
    whenMissing: {
      development: "메일을 보내지 않고 서버 로그에만 적음",
      production: "/api가 503",
    },
    guide: "README 「메일 잇기」",
  },
} as const satisfies Record<string, ServerEnvGroupSpec>;
```

- `ServerEnv`에 `readonly mailApiKey: string | null;`, `readServerEnv`가 돌려주는 객체에 `mailApiKey: has("mail") ? values.MAIL_API_KEY : null,`
- 형식을 보려면 `FORMAT_CHECKS`에 한 줄(틀리면 비어 있는 것과 같이 알림 — 값은 찍지 않음)

## 3. 읽는 곳 — `src/server/config/currentEnv.ts`

```ts
MAIL_API_KEY: process.env.MAIL_API_KEY,
```

두 목록이 다르면 `npm run check:layers`가 알려 줍니다.

## 4. 쓰는 곳 — 포트 · 구현 · 조립

1. `src/server/infra/ports.ts`에 `export interface Mailer { send(to: string, subject: string, text: string): Promise<void> }`
2. 구현 — `src/server/infra/mail.ts`(키로 메일 API를 부름) · 개발용(서버 로그에만 적음)
3. `src/server/container.ts`에서 `env.mailApiKey`가 있으면 진짜, 없으면 개발용을 골라 service에 넘김 — service는 `Mailer`만 앎
4. 메일 API의 패키지를 더하면 `scripts/check-layers.mjs`의 `PACKAGE_ONLY_IN`에 `infra/mail.ts`만 쓰게 한 줄, 까닭은 `docs/DECISIONS.md`에

## 5. 시험 · 문서

- `test/unit/env.test.ts` — 비었을 때 `missing`, 운영에서 `ready: false`
- `test/http/env.test.ts` — 개발 `GET /api/health`의 빈 키 목록에 하나가 늘어남(키 개수를 적은 시험을 고침)
- `.env.example`에 빈 값과 한국어 주석, README 2장 표에 한 줄, 값 얻는 법은 README에 절 하나
- Vercel Environment Variables에 넣고 다시 배포

## 화면 키 — `src/shared/config/env.ts`

`ENV_GROUPS`에 묶음 하나(`label` · `fields: { 이름: "NEXT_PUBLIC_…" }` · `whenMissing`)를 더하고 `src/shared/config/currentEnv.ts`에 `NEXT_PUBLIC_…: process.env.NEXT_PUBLIC_…,` 한 줄. Next.js는 `process.env.NEXT_PUBLIC_이름`을 글자 그대로 적은 곳만 값으로 바꿔 넣으므로 키마다 한 줄씩 적습니다(`process.env[key]`는 브라우저에서 비어 있음).
