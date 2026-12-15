import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Server-only admin authentication.
 *
 * The password lives in the `ADMIN_PASSWORD` environment variable, which is
 * never bundled into client JavaScript (unlike the old NEXT_PUBLIC_ variable).
 * If the variable is not set, the admin panel is closed for everyone.
 */

export const ADMIN_COOKIE = "fi_admin";
export const ADMIN_SESSION_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getPassword(): string | null {
  const value = process.env.ADMIN_PASSWORD?.trim();
  return value && value.length >= 8 ? value : null;
}

export function isAdminConfigured(): boolean {
  return getPassword() !== null;
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

function sign(expires: number, password: string): string {
  return createHmac("sha256", password)
    .update(`fun-israel-admin.${expires}`)
    .digest("hex");
}

export function checkPassword(candidate: unknown): boolean {
  const password = getPassword();
  if (!password || typeof candidate !== "string") return false;
  // Compare fixed-length digests so the length of the password is not leaked.
  const digest = (v: string) =>
    createHmac("sha256", "fun-israel-admin-compare").update(v).digest("hex");
  return safeEqual(digest(candidate), digest(password));
}

export function createSessionToken(): string | null {
  const password = getPassword();
  if (!password) return null;
  const expires = Math.floor(Date.now() / 1000) + ADMIN_SESSION_SECONDS;
  return `${expires}.${sign(expires, password)}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  const password = getPassword();
  if (!password || !token) return false;
  const [expiresRaw, signature] = token.split(".");
  const expires = Number(expiresRaw);
  if (!Number.isFinite(expires) || !signature) return false;
  if (expires < Math.floor(Date.now() / 1000)) return false;
  return safeEqual(signature, sign(expires, password));
}
