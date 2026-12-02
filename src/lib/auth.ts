import "server-only";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";

const cookieName = "charlie-admin-session";
const ttl = 60 * 60 * 8;
function secret() {
  const value = process.env.ADMIN_SESSION_SECRET;
  if (!value || value.length < 32) throw new Error("Admin authentication is not configured.");
  return value;
}
function signature(value: string) {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}
export function checkPassword(email: string, password: string) {
  const [salt, hash] = (process.env.ADMIN_PASSWORD_HASH || "").split(":");
  if (!salt || !hash || !process.env.ADMIN_EMAIL)
    throw new Error("Admin authentication is not configured.");
  const expected = Buffer.from(hash, "hex");
  const supplied = scryptSync(password, salt, 64);
  return (
    expected.length === supplied.length &&
    timingSafeEqual(expected, supplied) &&
    email.toLowerCase() === process.env.ADMIN_EMAIL.toLowerCase()
  );
}
export async function isAdmin() {
  await connection();
  const token = (await cookies()).get(cookieName)?.value;
  if (!token) return false;
  try {
    const [payload, signed, extra] = token.split(".");
    if (!payload || !signed || extra) return false;
    const expected = Buffer.from(signature(payload));
    const supplied = Buffer.from(signed);
    if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) return false;
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return data.role === "admin" && typeof data.exp === "number" && data.exp > Date.now();
  } catch {
    return false;
  }
}
export async function startSession() {
  const payload = Buffer.from(
    JSON.stringify({
      role: "admin",
      exp: Date.now() + ttl * 1000,
      nonce: randomBytes(16).toString("hex"),
    }),
  ).toString("base64url");
  (await cookies()).set(cookieName, `${payload}.${signature(payload)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: ttl,
  });
}
export async function endSession() {
  (await cookies()).delete(cookieName);
}
export class HttpError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
export function requireOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== request.headers.get("host"))
    throw new HttpError("This request is not allowed.", 403);
}
export async function requireAdmin(request: Request) {
  if (!(await isAdmin())) throw new HttpError("Please sign in again.", 401);
  if (request.method !== "GET") requireOrigin(request);
}
