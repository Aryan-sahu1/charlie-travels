import { endSession, requireOrigin } from "@/lib/auth";
import { apiError } from "@/lib/api";
export async function POST(request: Request) {
  try {
    requireOrigin(request);
    await endSession();
    return Response.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
