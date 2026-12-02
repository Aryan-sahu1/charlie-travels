import "server-only";
import { HttpError } from "@/lib/auth";
import { InputError } from "@/lib/content-validation";
export async function readJson(request: Request): Promise<Record<string, unknown>> {
  if (!request.headers.get("content-type")?.includes("application/json"))
    throw new HttpError("Expected JSON data.", 415);
  const reader = request.body?.getReader();
  if (!reader) throw new InputError("Missing request body.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 1100000) {
      await reader.cancel();
      throw new HttpError("Article is too large.", 413);
    }
    chunks.push(value);
  }
  try {
    const data = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error();
    return data;
  } catch {
    throw new InputError("Invalid JSON data.");
  }
}
export function apiError(error: unknown) {
  if (error instanceof HttpError)
    return Response.json({ error: error.message }, { status: error.status });
  if (error instanceof InputError) return Response.json({ error: error.message }, { status: 400 });
  const code = (error as { code?: string })?.code;
  if (code === "ER_DUP_ENTRY")
    return Response.json({ error: "That URL slug is already in use." }, { status: 409 });
  console.error(
    "Content operation failed:",
    code || (error instanceof Error ? error.name : "UnknownError"),
  );
  return Response.json(
    { error: "Could not complete the request. Please try again." },
    { status: 500 },
  );
}
export function idFrom(value: string) {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1 || id > 4294967295)
    throw new InputError("Invalid article ID.");
  return id;
}
