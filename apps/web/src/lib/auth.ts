import crypto from "crypto";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "vf_session";

export interface SessionPayload {
  userId: number;
  email: string;
  fullName: string;
}

function getJwtSecret(): Uint8Array {
  const secret =
    process.env.JWT_SECRET || "vietalley-food-dev-jwt-secret-change-in-prod";
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(getJwtSecret());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (
      typeof payload.userId !== "number" ||
      typeof payload.email !== "string" ||
      typeof payload.fullName !== "string"
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      email: payload.email,
      fullName: payload.fullName,
    };
  } catch {
    return null;
  }
}

export async function getSessionFromCookies(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function setSessionCookie(payload: SessionPayload): Promise<void> {
  const token = await createSessionToken(payload);
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE_NAME);
}

/**
 * Signed fb_psid token appended to Messenger pre-filled checkout URLs
 * so the payment webhook can safely notify the exact customer on Facebook Messenger.
 */
function getPsidSecret(): string {
  return (
    process.env.FB_PSID_SIGNING_SECRET ||
    process.env.JWT_SECRET ||
    "vietalley-food-dev-psid-secret"
  );
}

export function signFbPsid(psid: string): string {
  const sig = crypto
    .createHmac("sha256", getPsidSecret())
    .update(psid)
    .digest("hex")
    .slice(0, 24);
  return Buffer.from(`${psid}.${sig}`).toString("base64url");
}

export function verifyFbPsidToken(token?: string | null): string | null {
  if (!token) return null;
  try {
    const decoded = Buffer.from(token, "base64url").toString("utf8");
    const [psid, sig] = decoded.split(".");
    if (!psid || !sig) return null;
    const expected = crypto
      .createHmac("sha256", getPsidSecret())
      .update(psid)
      .digest("hex")
      .slice(0, 24);
    if (sig.length !== expected.length) return null;
    const valid = crypto.timingSafeEqual(
      Buffer.from(sig),
      Buffer.from(expected)
    );
    return valid ? psid : null;
  } catch {
    return null;
  }
}
