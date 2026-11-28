import crypto from "node:crypto";
import { cookies } from "next/headers";

export type UserRole = "TAMU" | "PENJAGA" | "PETUGAS" | "PEMILIK";

export interface SessionUser {
  id_pengguna: number;
  nama: string;
  username: string | null;
  email: string;
  no_hp: string;
  peran: UserRole;
}

const COOKIE_NAME = "stayo_session";
const AUTH_SECRET = process.env.STAYO_AUTH_SECRET || "stayo-yogyakarta-rkpl-secret-2026";

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const actualBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, "hex");
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function signPayload(payloadB64: string): string {
  return crypto.createHmac("sha256", AUTH_SECRET).update(payloadB64).digest("base64url");
}

export function encodeSession(user: SessionUser): string {
  const payload = Buffer.from(JSON.stringify(user), "utf8").toString("base64url");
  const sig = signPayload(payload);
  return `${payload}.${sig}`;
}

export function decodeSession(token: string | undefined | null): SessionUser | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = signPayload(payload);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!parsed || typeof parsed.id_pengguna !== "number" || !parsed.peran) return null;
    return parsed as SessionUser;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  return decodeSession(token);
}

export async function setSessionCookie(user: SessionUser): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_NAME, encodeSession(user), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export function roleHomePath(peran: UserRole): string {
  switch (peran) {
    case "PENJAGA":
      return "/penjaga";
    case "PETUGAS":
      return "/petugas";
    case "PEMILIK":
      return "/pemilik";
    default:
      return "/pesanan";
  }
}
