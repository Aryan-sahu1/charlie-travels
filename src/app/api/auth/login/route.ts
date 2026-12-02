import { checkPassword, requireOrigin, startSession, HttpError } from "@/lib/auth";
import { apiError, readJson } from "@/lib/api";
const attempts = { count: 0, reset: 0 };
export async function POST(request: Request) {
  try {
    requireOrigin(request);
    if (Date.now() > attempts.reset) {
      attempts.count = 0;
      attempts.reset = Date.now() + 60000;
    }
    if (++attempts.count > 10)
      throw new HttpError("Too many sign-in attempts. Try again in a minute.", 429);
    const input = await readJson(request);
    if (
      typeof input.email !== "string" ||
      typeof input.password !== "string" ||
      input.email.length > 254 ||
      input.password.length > 1024 ||
      !checkPassword(input.email.trim(), input.password)
    )
      throw new HttpError("Email or password is incorrect.", 401);
    await startSession();
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiError(error);
  }
}
