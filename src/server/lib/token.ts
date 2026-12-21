import "server-only";
import jwt from "jsonwebtoken";

/**
 * 토큰(JWT) — 사람 번호와 세션 번호 { id, sid }를 담아 서명합니다(DAY 55 · 60).
 * 서명 확인 · 만료 확인만 하고, 세션이 살아 있는지는 auth 서비스가 세션 저장소에서 봅니다.
 * 이 판은 토큰을 httpOnly 쿠키에 담아 브라우저가 저절로 보냅니다(lib/cookies.ts) — 화면 코드는 토큰을 모릅니다.
 */
export interface TokenPayload {
  id: number;
  sid: string;
}

/** 확인 실패 — expired(만료) · invalid(서명이 틀림 · 모양이 다름) */
export class TokenError extends Error {
  readonly reason: "expired" | "invalid";

  constructor(reason: "expired" | "invalid") {
    super(reason === "expired" ? "토큰이 만료되었습니다" : "토큰이 올바르지 않습니다");
    this.name = "TokenError";
    this.reason = reason;
  }
}

export interface TokenSigner {
  sign(payload: TokenPayload): string;
  /** 맞으면 payload, 틀리면 TokenError */
  verify(token: string): TokenPayload;
}

// 서명 방식을 하나로 고정 — 토큰 머리의 alg를 바꿔 보내는 공격을 막음
const ALGORITHM = "HS256";

export function createTokenSigner(secret: string, ttlSeconds: number): TokenSigner {
  return {
    sign(payload) {
      return jwt.sign({ id: payload.id, sid: payload.sid }, secret, { algorithm: ALGORITHM, expiresIn: ttlSeconds });
    },

    verify(token) {
      let decoded: string | jwt.JwtPayload;
      try {
        decoded = jwt.verify(token, secret, { algorithms: [ALGORITHM] });
      } catch (error) {
        throw new TokenError(error instanceof jwt.TokenExpiredError ? "expired" : "invalid");
      }
      // verify가 돌려주는 값은 string | JwtPayload — 숫자 id와 글자 sid가 있는지 확인(DAY 60)
      if (typeof decoded === "string" || typeof decoded.id !== "number" || typeof decoded.sid !== "string") {
        throw new TokenError("invalid");
      }
      return { id: decoded.id, sid: decoded.sid };
    },
  };
}
