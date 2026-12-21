import { josa } from "./josa";

/**
 * 필드 규칙 — 사용자가 보낸 값을 확인하고(parse), 저장된 값을 읽습니다(read).
 * models/ 파일의 규칙 한 벌을 화면(입력 칸의 maxLength)과 서버(controllers의 입력 확인)가 같이 씁니다.
 * db/schema.sql의 열 길이(VARCHAR(n))도 이 값과 같게 둡니다 — npm run check가 비교합니다.
 */

/** 필드 이름 → 그 필드의 오류 문장 */
export type FieldErrors = Readonly<Record<string, string>>;

/** 확인에 실패하면 던지는 오류 — message는 첫 오류 문장, fields는 필드마다 오류 문장 */
export class ValidationError extends Error {
  readonly fields: FieldErrors;

  constructor(message: string, fields: FieldErrors = {}) {
    super(message);
    this.name = "ValidationError";
    this.fields = fields;
  }
}

export interface FieldRule<V> {
  /** 오류 문장에 쓰는 이름 */
  readonly label: string;
  /** 입력 칸의 minLength */
  readonly minLength?: number;
  /** 입력 칸의 maxLength · db/schema.sql의 VARCHAR 길이로도 씀 */
  readonly maxLength?: number;
  /** 받은 값 확인 — 맞으면 다듬은 값(앞뒤 빈칸 지움), 틀리면 ValidationError */
  parse(value: unknown): V;
  /** 저장된 값 읽기 — 모양이 달라도 멈추지 않고 기본값 */
  read(value: unknown): V;
}

/** 입력값 모양 T의 필드마다 규칙 하나 */
export type FieldRules<T> = { readonly [K in keyof T]-?: FieldRule<T[K]> };

const asString = (value: unknown): string => (typeof value === "string" ? value : "");

/** 글자 — 앞뒤 빈칸을 지우고 1자 이상 maxLength자 이하 */
export function text(label: string, maxLength: number): FieldRule<string> {
  return {
    label,
    maxLength,
    parse(value) {
      const trimmed = asString(value).trim();
      if (trimmed.length === 0 || trimmed.length > maxLength) {
        throw new ValidationError(`${josa(label, "은", "는")} 1~${maxLength}자로 적어 주세요.`);
      }
      return trimmed;
    },
    read: asString,
  };
}

/** 다른 데이터를 가리키는 번호(1 이상의 정수) — 예 : 댓글의 postId. 주소에서 온 글자("3")도 받음 */
export function ref(label: string): FieldRule<number> {
  return {
    label,
    parse(value) {
      const id = toId(value);
      if (id === null) throw new ValidationError(`${josa(label, "이", "가")} 없습니다.`);
      return id;
    },
    read: (value) => toId(value) ?? 0,
  };
}

/** 1 이상의 정수로 — 아니면 null. 주소의 id(/posts/3)를 읽을 때도 씀 */
export function toId(value: unknown): number | null {
  const id = typeof value === "number" ? value : typeof value === "string" && /^\d+$/.test(value) ? Number(value) : NaN;
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

/** https://로 시작하는 주소 */
export function httpsUrl(label: string, maxLength = 2000): FieldRule<string> {
  return {
    label,
    maxLength,
    parse(value) {
      const url = asString(value).trim();
      if (!/^https:\/\/\S+$/.test(url) || url.length > maxLength) {
        throw new ValidationError(`${josa(label, "은", "는")} https://로 시작하는 ${maxLength}자 이하의 주소여야 합니다.`);
      }
      return url;
    },
    read: asString,
  };
}

/** 참 · 거짓 — 예 : 할 일의 done(docs/recipes/add-resource.md) */
export function flag(label: string): FieldRule<boolean> {
  return {
    label,
    parse(value) {
      if (typeof value !== "boolean") throw new ValidationError(`${josa(label, "은", "는")} 참 · 거짓으로 보내야 합니다.`);
      return value;
    },
    read: (value) => value === true,
  };
}

/** 이메일 — 앞뒤 빈칸을 지우고 소문자로(같은 주소를 대소문자만 바꿔 두 번 가입하지 않게) */
export function email(label = "이메일", maxLength = 254): FieldRule<string> {
  return {
    label,
    maxLength,
    parse(value) {
      const address = asString(value).trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) || address.length > maxLength) {
        throw new ValidationError(`${label} 형식이 아닙니다.`);
      }
      return address;
    },
    read: asString,
  };
}

/**
 * 새 비밀번호 — 앞뒤 빈칸도 비밀번호의 일부라 지우지 않음.
 * bcrypt는 72바이트까지만 쓰므로(그 뒤는 버림) 더 긴 값은 받지 않음 — 한글은 한 글자가 3바이트
 */
export function newPassword(label = "비밀번호", minLength = 8, maxBytes = 72): FieldRule<string> {
  return {
    label,
    minLength,
    parse(value) {
      const password = asString(value);
      if (password.length < minLength || new TextEncoder().encode(password).length > maxBytes) {
        throw new ValidationError(`${josa(label, "은", "는")} ${minLength}자 이상 ${maxBytes}바이트 이하로 적어 주세요.`);
      }
      return password;
    },
    read: asString,
  };
}

/** 비어 있지만 않으면 되는 값 — 로그인할 때의 비밀번호 */
export function required(label: string): FieldRule<string> {
  return {
    label,
    parse(value) {
      const raw = asString(value);
      if (!raw) throw new ValidationError(`${josa(label, "을", "를")} 적어 주세요.`);
      return raw;
    },
    read: asString,
  };
}

const keysOf = <T>(rules: FieldRules<T>) => Object.keys(rules) as (keyof T)[];

/** 규칙 하나를 돌려 보고 틀리면 errors에 문장을 남김 */
function tryParse<V>(rule: FieldRule<V>, value: unknown, key: string, errors: Record<string, string>): V | undefined {
  try {
    return rule.parse(value);
  } catch (error) {
    if (!(error instanceof ValidationError)) throw error;
    errors[key] = error.message;
    return undefined;
  }
}

function throwIfAny(errors: Record<string, string>): void {
  const messages = Object.values(errors);
  if (messages.length > 0) throw new ValidationError(messages[0], errors);
}

/** 입력값 전체 확인 — 규칙에 있는 필드만 담아 돌려줌(모르는 필드는 버림). 틀린 필드가 있으면 모두 모아 ValidationError */
export function parseFields<T>(rules: FieldRules<T>, input: unknown): T {
  const source = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;
  const result = {} as T; // 아래 반복에서 규칙의 필드를 모두 채움(틀리면 던짐)
  const errors: Record<string, string> = {};
  for (const key of keysOf(rules)) {
    const value = tryParse(rules[key], source[key as string], key as string, errors);
    if (value !== undefined) result[key] = value;
  }
  throwIfAny(errors);
  return result;
}

/** 고치기 — 고칠 수 있는 필드(editable) 가운데 들어온 것만 확인 */
export function parsePatch<T>(rules: FieldRules<T>, patch: unknown, editable: readonly (keyof T)[]): Partial<T> {
  const source = (typeof patch === "object" && patch !== null ? patch : {}) as Record<string, unknown>;
  const result: Partial<T> = {};
  const errors: Record<string, string> = {};
  for (const key of editable) {
    if (source[key as string] === undefined) continue;
    const value = tryParse(rules[key], source[key as string], key as string, errors);
    if (value !== undefined) result[key] = value;
  }
  throwIfAny(errors);
  if (Object.keys(result).length === 0) throw new ValidationError("고칠 내용이 없습니다.");
  return result;
}

/** 저장된 데이터 읽기 — 규칙에 있는 필드만 */
export function readFields<T>(rules: FieldRules<T>, data: Record<string, unknown>): T {
  const result = {} as T; // 아래 반복에서 규칙의 필드를 모두 채움
  for (const key of keysOf(rules)) result[key] = rules[key].read(data[key as string]);
  return result;
}
