import crypto from "crypto";
import type { NextRequest, NextResponse } from "next/server";

export const VOTER_COOKIE_NAME = "bdca_voter_id";
const ADMIN_HEADER_NAME = "x-admin-code";

export function verifyVoterCookieValue(
  existingCookie: string | undefined
): string | undefined {
  if (!existingCookie) return undefined;
  const { voterCookieSecret } = getAppConfig();
  const [rawId, signature] = existingCookie.split(".");
  if (!rawId || !signature) return undefined;

  const expected = signToken(rawId, voterCookieSecret);
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf)) {
    return hashFingerprint(rawId, voterCookieSecret);
  }
  return undefined;
}

export function getAppConfig() {
  return {
    databaseUrl: process.env.DATABASE_URL?.trim() || "",
    adminAccessCode: process.env.ADMIN_ACCESS_CODE?.trim() || "bdca-admin-2026",
    voterCookieSecret:
      process.env.VOTER_COOKIE_SECRET?.trim() || "bdca-ideas-hub-local-voter-secret",
  };
}

function signToken(value: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(value).digest("hex").slice(0, 24);
}

function hashFingerprint(rawId: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(`voter:${rawId}`).digest("hex");
}

export function resolveVoterSession(request: NextRequest): {
  fingerprint: string;
  cookieToSet: string | null;
} {
  const { voterCookieSecret } = getAppConfig();
  const existingCookie = request.cookies.get(VOTER_COOKIE_NAME)?.value;

  if (existingCookie) {
    const [rawId, signature] = existingCookie.split(".");
    if (rawId && signature) {
      const expected = signToken(rawId, voterCookieSecret);
      const sigBuf = Buffer.from(signature);
      const expBuf = Buffer.from(expected);
      if (sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf)) {
        return {
          fingerprint: hashFingerprint(rawId, voterCookieSecret),
          cookieToSet: null,
        };
      }
    }
  }

  const newId = crypto.randomUUID();
  const signed = `${newId}.${signToken(newId, voterCookieSecret)}`;
  return {
    fingerprint: hashFingerprint(newId, voterCookieSecret),
    cookieToSet: signed,
  };
}

export function attachVoterCookie(
  response: NextResponse,
  cookieValue: string | null,
  request?: NextRequest
): NextResponse {
  if (!cookieValue) return response;
  const forwardedProto = request?.headers.get("x-forwarded-proto");
  const isHttps =
    forwardedProto === "https" || request?.nextUrl.protocol === "https:";
  response.cookies.set(VOTER_COOKIE_NAME, cookieValue, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return response;
}

export function isAdminAuthorized(request: NextRequest): boolean {
  const { adminAccessCode } = getAppConfig();
  const provided = request.headers.get(ADMIN_HEADER_NAME)?.trim();
  if (!provided || !adminAccessCode) return false;

  const providedBuf = Buffer.from(provided);
  const expectedBuf = Buffer.from(adminAccessCode);
  if (providedBuf.length !== expectedBuf.length) return false;

  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}
