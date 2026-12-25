import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";

const COOKIE = "mw_session";
function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET must contain at least 32 characters.");
  return new TextEncoder().encode(secret);
}
export type MyWhooshSession = {
  accessToken: string;
  whooshId: string;
  username?: string;
};
export async function saveSession(data: MyWhooshSession) {
  const token = await new SignJWT(data)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(key());
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production",
    sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7
  });
}
export async function readSession(): Promise<MyWhooshSession | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    return {
      accessToken: String(payload.accessToken || ""),
      whooshId: String(payload.whooshId || ""),
      username: payload.username ? String(payload.username) : undefined
    };
  } catch { return null; }
}
export async function clearSession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}
